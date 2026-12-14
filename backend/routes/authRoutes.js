const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");

const router = express.Router();

// Generate a unique referral code
const generateReferralCode = async (session) => {
  let referralCode;
  let existingUser;

  do {
    referralCode =
      "SKIN" + crypto.randomBytes(4).toString("hex").toUpperCase();

    existingUser = await User.findOne({
      referralCode,
    }).session(session);
  } while (existingUser);

  return referralCode;
};

// ===============================
// USER REGISTRATION
// ===============================
router.post("/register", async (req, res) => {
  const session = await User.startSession();

  try {
    const {
      name,
      email,
      password,
      referralCode: enteredReferralCode,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all required fields",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let createdUser;

    await session.withTransaction(async () => {
      let referrer = null;

      // Validate referral code
      if (
        enteredReferralCode &&
        enteredReferralCode.trim()
      ) {
        referrer = await User.findOne({
          referralCode: enteredReferralCode.trim().toUpperCase(),
          role: "user",
          isActive: true,
        }).session(session);

        if (!referrer) {
          throw new Error("Invalid referral code");
        }
      }

      // Generate unique referral code for new customer
      const newReferralCode = await generateReferralCode(session);

      const user = new User({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        referralCode: newReferralCode,
        referredBy: referrer ? referrer._id : null,
        referralSignupRewardGranted: !!referrer,
      });

      await user.save({ session });

      // Give 100 points to the referrer
      if (referrer) {
        await User.updateOne(
          { _id: referrer._id },
          {
            $inc: { points: 100 },
          },
          { session }
        );
      }

      createdUser = user;
    });

    // Generate login token
    const token = jwt.sign(
      {
        id: createdUser._id,
        role: createdUser.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        referralCode: createdUser.referralCode,
        referredBy: createdUser.referredBy,
        points: createdUser.points,
      },
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(
      error.message === "Invalid referral code" ? 400 : 500
    ).json({
      message:
        error.message === "Invalid referral code"
          ? error.message
          : "Registration failed",
    });
  } finally {
    await session.endSession();
  }
});

// ===============================
// USER LOGIN
// ===============================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: "Your account is inactive",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        referralCode: user.referralCode,
        points: user.points,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Login failed",
    });
  }
});

module.exports = router;