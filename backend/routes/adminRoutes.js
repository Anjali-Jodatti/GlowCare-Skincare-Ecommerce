const express = require("express");
const mongoose = require("mongoose");

const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Admin access protection
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Admin access required",
    });
  }

  next();
};

// 1. Dashboard statistics and sales overview
router.get("/dashboard", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();

    const startOfYear = new Date(currentYear, 0, 1);
    const startOfNextYear = new Date(currentYear + 1, 0, 1);

    const [
      totalProducts,
      activeProducts,
      totalUsers,
      totalOrders,
      revenueResult,
      recentOrders,
      salesOverview,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      User.countDocuments({ role: "user" }),
      Order.countDocuments(),

      Order.aggregate([
        { $match: { paymentStatus: "Successful" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5),

      Order.aggregate([
        {
          $match: {
            paymentStatus: "Successful",
            createdAt: {
              $gte: startOfYear,
              $lt: startOfNextYear,
            },
          },
        },
        {
          $group: {
            _id: { $month: "$createdAt" },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.status(200).json({
      message: "Dashboard data fetched successfully",
      statistics: {
        totalProducts,
        activeProducts,
        totalUsers,
        totalOrders,
        totalRevenue: revenueResult[0]?.total || 0,
      },
      recentOrders,
      salesOverview,
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      message: "Unable to fetch dashboard data",
    });
  }
});

// 2. Get all customer orders
router.get("/orders", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "All orders fetched successfully",
      orders,
    });
  } catch (error) {
    console.error("Admin orders error:", error.message);

    res.status(500).json({
      message: "Unable to fetch orders",
    });
  }
});

// 3. Update order status and grant rewards
router.patch(
  "/orders/:id/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    const { orderStatus } = req.body;

    const allowedStatuses = [
      "Placed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const session = await mongoose.startSession();

    try {
      let updatedOrder;
      let referralRewardGranted = false;
      let purchaseRewardGranted = false;

      await session.withTransaction(async () => {
        const order = await Order.findById(req.params.id).session(session);

        if (!order) {
          throw new Error("Order not found");
        }

        if (order.orderStatus === "Cancelled") {
          throw new Error("This order is already cancelled");
        }

        if (
          order.orderStatus === "Delivered" &&
          orderStatus === "Cancelled"
        ) {
          throw new Error("Delivered orders cannot be cancelled");
        }

        // Restore stock when an order is cancelled
        if (orderStatus === "Cancelled") {
          for (const item of order.items) {
            const productId = item.product?._id || item.product;

            const product = await Product.findByIdAndUpdate(
              productId,
              { $inc: { stock: item.quantity } },
              { new: true, session }
            );

            if (!product) {
              throw new Error(
                "A product could not be found while restoring stock"
              );
            }
          }
        }

        const previousStatus = order.orderStatus;

        order.orderStatus = orderStatus;
        await order.save({ session });

        // Grant rewards only after successful delivery
        if (
          orderStatus === "Delivered" &&
          previousStatus !== "Delivered" &&
          order.paymentStatus === "Successful"
        ) {
          // 1. Normal purchase reward: 1 point per ₹100
          if (!order.rewardPointsGranted) {
            const earnedPoints = Math.floor(order.totalAmount / 100);

            if (earnedPoints > 0) {
              const customer = await User.findByIdAndUpdate(
                order.user,
                {
                  $inc: { points: earnedPoints },
                  $push: {
                    walletTransactions: {
                      type: "Earned",
                      points: earnedPoints,
                      description: `Purchase reward for order #${order._id}`,
                      order: order._id,
                    },
                  },
                },
                {
                  new: true,
                  session,
                  runValidators: true,
                }
              );

              if (!customer) {
                throw new Error("Customer could not be found");
              }

              order.rewardPointsEarned = earnedPoints;
              order.rewardPointsGranted = true;
              purchaseRewardGranted = true;

              console.log(
                "Purchase reward granted:",
                customer.email,
                "Points:",
                earnedPoints
              );
            } else {
              // Prevent repeated processing of orders below ₹100
              order.rewardPointsGranted = true;
            }
          }

          // 2. First delivered purchase referral reward
          const referredCustomer = await User.findById(
            order.user
          ).session(session);

          if (
            referredCustomer &&
            referredCustomer.referredBy &&
            referredCustomer.referralPurchaseRewardGranted !== true
          ) {
            const rewardedCustomer = await User.findOneAndUpdate(
              {
                _id: referredCustomer._id,
                referredBy: { $ne: null },
                referralPurchaseRewardGranted: { $ne: true },
              },
              {
                $inc: { points: 100 },
                $set: { referralPurchaseRewardGranted: true },
                $push: {
                  walletTransactions: {
                    type: "Referral",
                    points: 100,
                    description: "Referral first purchase bonus",
                    order: order._id,
                  },
                },
              },
              {
                new: true,
                session,
                runValidators: true,
              }
            );

            if (rewardedCustomer) {
              const referrer = await User.findByIdAndUpdate(
                rewardedCustomer.referredBy,
                {
                  $inc: { points: 100 },
                  $push: {
                    walletTransactions: {
                      type: "Referral",
                      points: 100,
                      description: "Referral first purchase bonus",
                      order: order._id,
                    },
                  },
                },
                {
                  new: true,
                  session,
                  runValidators: true,
                }
              );

              if (!referrer) {
                throw new Error(
                  "Referring customer could not be found"
                );
              }

              referralRewardGranted = true;

              console.log(
                "Referral rewards granted:",
                "Referred customer:",
                rewardedCustomer.email,
                "Referrer:",
                referrer.email
              );
            }
          }

          await order.save({ session });
        }

        updatedOrder = order;
      });

      const populatedOrder = await Order.findById(updatedOrder._id)
        .populate("user", "name email");

      let message = "Order status updated successfully";

      if (purchaseRewardGranted && referralRewardGranted) {
        message =
          "Order delivered! Purchase and referral rewards granted successfully.";
      } else if (purchaseRewardGranted) {
        message =
          "Order delivered! Purchase reward points granted successfully.";
      } else if (referralRewardGranted) {
        message =
          "Order delivered! Referral rewards granted to both customers.";
      }

      res.status(200).json({
        message,
        order: populatedOrder,
        purchaseRewardGranted,
        referralRewardGranted,
      });
    } catch (error) {
      console.error("Update order status error:", error.message);

      res.status(400).json({
        message: error.message || "Unable to update order status",
      });
    } finally {
      await session.endSession();
    }
  }
);

// 4. Get all registered customers
router.get("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find({ role: "user" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    console.error("Admin users error:", error.message);

    res.status(500).json({
      message: "Unable to fetch users",
    });
  }
});

// 5. Activate or deactivate a customer account
router.patch(
  "/users/:id/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { isActive } = req.body;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          message: "Please provide a valid account status",
        });
      }

      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          message: "Invalid user ID",
        });
      }

      const user = await User.findOneAndUpdate(
        {
          _id: req.params.id,
          role: "user",
        },
        { isActive },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!user) {
        return res.status(404).json({
          message: "Customer not found",
        });
      }

      res.status(200).json({
        message: isActive
          ? "Customer account activated successfully"
          : "Customer account deactivated successfully",
        user,
      });
    } catch (error) {
      console.error("Update user status error:", error.message);

      res.status(500).json({
        message: "Unable to update customer status",
      });
    }
  }
);

// 6. Get products with low stock
router.get(
  "/low-stock",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const threshold = 10;

      const products = await Product.find({
        stock: { $lte: threshold },
        isActive: true,
      }).sort({ stock: 1 });

      res.status(200).json({
        message: "Low stock products fetched successfully",
        threshold,
        count: products.length,
        products,
      });
    } catch (error) {
      console.error("Low stock products error:", error.message);

      res.status(500).json({
        message: "Unable to fetch low stock products",
      });
    }
  }
);

// 7. Get product-wise sales report
router.get(
  "/sales-report",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const salesReport = await Order.aggregate([
        {
          $match: {
            paymentStatus: "Successful",
          },
        },
        {
          $unwind: "$items",
        },
        {
          $group: {
            _id: "$items.product",
            productName: { $first: "$items.name" },
            totalQuantitySold: { $sum: "$items.quantity" },
            totalRevenue: {
              $sum: {
                $multiply: ["$items.price", "$items.quantity"],
              },
            },
          },
        },
        {
          $sort: {
            totalQuantitySold: -1,
          },
        },
      ]);

      const totalProductsSold = salesReport.reduce(
        (total, item) => total + item.totalQuantitySold,
        0
      );

      const totalSalesRevenue = salesReport.reduce(
        (total, item) => total + item.totalRevenue,
        0
      );

      res.status(200).json({
        message: "Product sales report fetched successfully",
        totalProductsSold,
        totalSalesRevenue,
        salesReport,
      });
    } catch (error) {
      console.error("Sales report error:", error.message);

      res.status(500).json({
        message: "Unable to fetch product sales report",
      });
    }
  }
);

module.exports = router;