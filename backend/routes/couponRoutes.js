const express = require("express");
const mongoose = require("mongoose");

const Coupon = require("../models/Coupon");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Admin access protection
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Admin access required.",
    });
  }

  next();
};

// Admin: Create a coupon
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minimumOrderAmount,
      maximumDiscount,
      expiryDate,
      usageLimit,
    } = req.body;

    if (
      !code ||
      !description ||
      !["Percentage", "Fixed"].includes(discountType) ||
      !Number.isFinite(Number(discountValue)) ||
      Number(discountValue) <= 0 ||
      !expiryDate
    ) {
      return res.status(400).json({
        message: "Please provide valid coupon details.",
      });
    }

    if (
      discountType === "Percentage" &&
      Number(discountValue) > 100
    ) {
      return res.status(400).json({
        message: "Percentage discount cannot exceed 100%.",
      });
    }

    const parsedExpiry = new Date(expiryDate);

    if (
      Number.isNaN(parsedExpiry.getTime()) ||
      parsedExpiry <= new Date()
    ) {
      return res.status(400).json({
        message: "Expiry date must be in the future.",
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();

    const existingCoupon = await Coupon.findOne({
      code: normalizedCode,
    });

    if (existingCoupon) {
      return res.status(409).json({
        message: "This coupon code already exists.",
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      description: String(description).trim(),
      discountType,
      discountValue: Number(discountValue),
      minimumOrderAmount: Number(minimumOrderAmount) || 0,
      maximumDiscount:
        maximumDiscount === "" ||
        maximumDiscount === undefined ||
        maximumDiscount === null
          ? null
          : Number(maximumDiscount),
      expiryDate: parsedExpiry,
      usageLimit:
        usageLimit === undefined || usageLimit === ""
          ? 100
          : Number(usageLimit),
    });

    res.status(201).json({
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || "Unable to create coupon.",
    });
  }
});

// Admin: Get all coupons
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });

    res.status(200).json({
      coupons,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch coupons.",
    });
  }
});

// Customer: Get all available active coupons
router.get("/available", authMiddleware, async (req, res) => {
  try {
    const coupons = await Coupon.find({
      isActive: true,
      expiryDate: { $gt: new Date() },
      $expr: { $lt: ["$usedCount", "$usageLimit"] },
    })
      .select(
        "code description discountType discountValue minimumOrderAmount maximumDiscount expiryDate"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: "Available coupons fetched successfully.",
      coupons,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch available coupons.",
    });
  }
});

// Customer: Validate a coupon
router.post("/validate", authMiddleware, async (req, res) => {
  try {
    const { code, orderAmount } = req.body;
    const amount = Number(orderAmount);

    if (
      !code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid coupon code and order amount.",
      });
    }

    const coupon = await Coupon.findOne({
      code: String(code).trim().toUpperCase(),
      isActive: true,
      expiryDate: { $gt: new Date() },
    });

    if (!coupon) {
      return res.status(404).json({
        message: "Invalid, inactive, or expired coupon.",
      });
    }

    if (coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        message: "This coupon has reached its usage limit.",
      });
    }

    if (amount < coupon.minimumOrderAmount) {
      return res.status(400).json({
        message: `Minimum order amount is ₹${coupon.minimumOrderAmount}.`,
      });
    }

    let discount = 0;

    if (coupon.discountType === "Percentage") {
      discount = (amount * coupon.discountValue) / 100;

      if (coupon.maximumDiscount !== null) {
        discount = Math.min(discount, coupon.maximumDiscount);
      }
    } else {
      discount = coupon.discountValue;
    }

    discount = Math.min(discount, amount);

    res.status(200).json({
      message: "Coupon applied successfully.",
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
      discount,
      finalAmount: amount - discount,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to validate coupon.",
    });
  }
});

// Admin: Activate or deactivate a coupon
router.patch(
  "/:id/status",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          message: "Invalid coupon ID.",
        });
      }

      if (typeof req.body.isActive !== "boolean") {
        return res.status(400).json({
          message: "Please provide a valid coupon status.",
        });
      }

      const coupon = await Coupon.findByIdAndUpdate(
        req.params.id,
        { isActive: req.body.isActive },
        { new: true, runValidators: true }
      );

      if (!coupon) {
        return res.status(404).json({
          message: "Coupon not found.",
        });
      }

      res.status(200).json({
        message: "Coupon status updated successfully.",
        coupon,
      });
    } catch (error) {
      res.status(500).json({
        message: "Unable to update coupon status.",
      });
    }
  }
);

module.exports = router;