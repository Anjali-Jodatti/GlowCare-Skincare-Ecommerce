const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const Coupon = require("../models/Coupon");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Place a new order
router.post("/", authMiddleware, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { items, shippingAddress } = req.body;

    const redeemPoints =
      req.body.redeemPoints === undefined
        ? 0
        : Number(req.body.redeemPoints);

    const couponCode = String(req.body.couponCode || "")
      .trim()
      .toUpperCase();

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    if (!Number.isInteger(redeemPoints) || redeemPoints < 0) {
      return res.status(400).json({
        message: "Invalid wallet points.",
      });
    }

    const requiredFields = [
      "fullName",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    const missingField = requiredFields.some(
      (field) =>
        !shippingAddress ||
        !String(shippingAddress[field] || "").trim()
    );

    if (missingField) {
      return res.status(400).json({
        message: "Please provide complete delivery details.",
      });
    }

    const orderItems = [];
    let totalAmount = 0;
    let newOrder;

    await session.withTransaction(async () => {
      orderItems.length = 0;
      totalAmount = 0;

      // Validate products and reserve stock
      for (const item of items) {
        const quantity = Number(item.quantity);

        if (
          !item.productId ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          throw new Error("Invalid product or quantity.");
        }

        const product = await Product.findById(item.productId)
          .session(session);

        if (!product || !product.isActive) {
          throw new Error("A product in your cart is unavailable.");
        }

        if (product.stock < quantity) {
          throw new Error(
            `Insufficient stock for ${product.name}. Available stock: ${product.stock}.`
          );
        }

        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            stock: { $gte: quantity },
            isActive: true,
          },
          {
            $inc: { stock: -quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedProduct) {
          throw new Error(`Unable to reserve stock for ${product.name}.`);
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity,
        });

        totalAmount += product.price * quantity;
      }

      // Validate wallet redemption
      if (redeemPoints > Math.floor(totalAmount)) {
        throw new Error(
          "You cannot redeem more points than your order total."
        );
      }

      // Deduct wallet points
      if (redeemPoints > 0) {
        const updatedUser = await User.findOneAndUpdate(
          {
            _id: req.user.id,
            points: { $gte: redeemPoints },
          },
          {
            $inc: { points: -redeemPoints },
            $push: {
              walletTransactions: {
                type: "Redeemed",
                points: redeemPoints,
                description: "Wallet points redeemed during checkout",
              },
            },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedUser) {
          throw new Error(
            "Insufficient wallet points. Please refresh your wallet."
          );
        }
      }

      // Calculate amount after wallet redemption
      const amountAfterWallet = totalAmount - redeemPoints;

      // Validate and apply coupon
      let couponDiscount = 0;
      let appliedCouponCode = null;

      if (couponCode) {
        const coupon = await Coupon.findOneAndUpdate(
          {
            code: couponCode,
            isActive: true,
            expiryDate: { $gt: new Date() },
            $expr: {
              $lt: ["$usedCount", "$usageLimit"],
            },
          },
          {
            $inc: { usedCount: 1 },
          },
          {
            new: true,
            session,
          }
        );

        if (!coupon) {
          throw new Error(
            "Invalid, expired, inactive, or fully used coupon."
          );
        }

        if (amountAfterWallet < coupon.minimumOrderAmount) {
          throw new Error(
            `Minimum order amount for this coupon is ₹${coupon.minimumOrderAmount}.`
          );
        }

        if (coupon.discountType === "Percentage") {
          couponDiscount =
            (amountAfterWallet * coupon.discountValue) / 100;

          if (coupon.maximumDiscount !== null) {
            couponDiscount = Math.min(
              couponDiscount,
              coupon.maximumDiscount
            );
          }
        } else {
          couponDiscount = coupon.discountValue;
        }

        couponDiscount = Math.min(
          couponDiscount,
          amountAfterWallet
        );

        appliedCouponCode = coupon.code;
      }

      // Calculate final order amount
      const finalAmount =
        amountAfterWallet - couponDiscount;

      newOrder = new Order({
        user: req.user.id,
        items: orderItems,
        shippingAddress,
        totalAmount: finalAmount,
        redeemedPoints: redeemPoints,
        couponCode: appliedCouponCode,
        couponDiscount,
        paymentMethod: "Simulated Payment",
        paymentStatus: "Successful",
        orderStatus: "Placed",
      });

      await newOrder.save({ session });
    });

    return res.status(201).json({
      message: "Your simulated order has been placed successfully!",
      order: newOrder,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message || "Unable to place your order.",
    });
  } finally {
    await session.endSession();
  }
});

// Cancel an order and restore stock, wallet points, and coupon usage
router.patch("/:id/cancel", authMiddleware, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: req.params.id,
        user: req.user.id,
      }).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      if (order.orderStatus !== "Placed") {
        throw new Error(
          "Only orders with Placed status can be cancelled."
        );
      }

      // Restore product stock
      for (const item of order.items) {
        const productId = item.product?._id || item.product;

        if (!productId) {
          throw new Error(
            "A product could not be found. Please contact support."
          );
        }

        const product = await Product.findByIdAndUpdate(
          productId,
          {
            $inc: { stock: item.quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!product) {
          throw new Error(
            "A product could not be found. Please contact support."
          );
        }
      }

      // Refund redeemed wallet points
      if (order.redeemedPoints > 0) {
        await User.findByIdAndUpdate(
          order.user,
          {
            $inc: { points: order.redeemedPoints },
            $push: {
              walletTransactions: {
                type: "Earned",
                points: order.redeemedPoints,
                description: `Wallet points refunded for cancelled order #${order._id}`,
                order: order._id,
              },
            },
          },
          {
            new: true,
            session,
          }
        );
      }

      // Release coupon usage
      if (order.couponCode) {
        await Coupon.findOneAndUpdate(
          {
            code: order.couponCode,
            usedCount: { $gt: 0 },
          },
          {
            $inc: { usedCount: -1 },
          },
          {
            new: true,
            session,
          }
        );
      }

      order.orderStatus = "Cancelled";
      await order.save({ session });

      cancelledOrder = order;
    });

    return res.status(200).json({
      message: "Your order has been cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message || "Unable to cancel your order.",
    });
  } finally {
    await session.endSession();
  }
});

// Get logged-in user's orders
router.get("/my-orders", authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user.id,
    })
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Orders fetched successfully.",
      orders,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
});

module.exports = router;