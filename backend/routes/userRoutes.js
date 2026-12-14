const express = require("express");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const bcrypt = require("bcryptjs");

const router = express.Router();

// 1. Get Logged-in User Profile
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Profile error:", error.message);

    res.status(500).json({
      message: "Unable to fetch profile",
    });
  }
});

// 2. Update User Profile
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.id },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already used by another account",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        name: name.trim(),
        email: normalizedEmail,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("Profile update error:", error.message);

    res.status(500).json({
      message: "Unable to update profile",
    });
  }
});

// 3. Get Customer Wallet and Transaction History
router.get("/wallet", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("name email points walletTransactions");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const transactions = user.walletTransactions || [];

    const totalEarned = transactions
      .filter((transaction) =>
        ["Earned", "Referral"].includes(transaction.type)
      )
      .reduce((total, transaction) => total + transaction.points, 0);

    const totalRedeemed = transactions
      .filter((transaction) => transaction.type === "Redeemed")
      .reduce((total, transaction) => total + transaction.points, 0);

    res.status(200).json({
      message: "Wallet details fetched successfully",

      wallet: {
        customerName: user.name,
        email: user.email,

        points: user.points || 0,

        // 1 point = ₹1
        balance: user.points || 0,

        totalEarned,
        totalRedeemed,

        transactions: transactions.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        ),
      },
    });
  } catch (error) {
    console.error("Wallet error:", error.message);

    res.status(500).json({
      message: "Unable to fetch wallet details",
    });
  }
});

// 4. Change User Password
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Please provide current and new passwords",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error.message);

    res.status(500).json({
      message: "Unable to change password",
    });
  }
});

module.exports = router;