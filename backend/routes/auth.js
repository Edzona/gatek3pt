import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import { sendVerificationEmail, sendLoginVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail } from '../utils/emailService.js';

const router = express.Router();

const getAdminEmails = () => {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  console.log(`Admin emails configured: ${JSON.stringify(adminEmails)}`);
  console.log(`ADMIN_EMAILS env var: "${process.env.ADMIN_EMAILS}"`);
  return adminEmails;
};

const isAdminEmail = (email) => {
  const adminEmails = getAdminEmails();
  const normalizedEmail = (email || "").trim().toLowerCase();
  const isAdmin = adminEmails.includes(normalizedEmail);
  console.log(`Checking if ${normalizedEmail} is admin: ${isAdmin}`);
  return isAdmin;
};

// Register
router.post("/register", async (req, res) => {
  const { email, password, name } = req.body;

  try {
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const hash = await bcrypt.hash(password, 10);
    const isAdmin = isAdminEmail(email);
    
    // Admin users are automatically verified
    if (isAdmin) {
      const newUser = new User({ 
        email, 
        password: hash, 
        name,
        isEmailVerified: true
      });
      await newUser.save();

      // Generate JWT token for immediate login
      const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET);

      res.json({
        message: "Admin registration successful! You are automatically logged in.",
        token,
        user: {
          _id: newUser._id,
          email: newUser.email,
          name: newUser.name || "",
          isEmailVerified: true,
        },
        isAdmin: true
      });
    } else {
      // Generate email verification token for regular users
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      const newUser = new User({ 
        email, 
        password: hash, 
        name,
        emailVerificationToken: verificationToken,
        emailVerificationExpires: verificationExpires
      });
      await newUser.save();

      // Send verification email
      const emailSent = await sendVerificationEmail(email, verificationToken, name || 'User');
      
      if (!emailSent) {
        console.warn('Failed to send verification email, but user was created');
      }

      // Don't send JWT token until email is verified
      res.json({
        message: "Registration successful! Please check your email to verify your account.",
        emailSent: emailSent,
        userId: newUser._id
      });
    }
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

// Login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Incorrect password" });

    // Auto-verify admin users if they aren't already verified
    const userIsAdmin = isAdminEmail(user.email);
    console.log(`Login attempt for ${user.email}: isAdmin=${userIsAdmin}, isEmailVerified=${user.isEmailVerified}`);
    
    if (userIsAdmin && !user.isEmailVerified) {
      console.log(`Auto-verifying admin user: ${user.email}`);
      user.isEmailVerified = true;
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;
      await user.save();
    }

    // Check if email is verified (skip for admin users)
    if (!user.isEmailVerified && !isAdminEmail(user.email)) {
      // Check rate limiting - only send email if last one was sent more than 2 minutes ago
      const now = new Date();
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
      
      let emailSent = false;
      let shouldSendEmail = !user.lastVerificationEmailSent || user.lastVerificationEmailSent < twoMinutesAgo;
      
      if (shouldSendEmail) {
        // Generate new verification token and send email automatically
        const verificationToken = crypto.randomBytes(32).toString('hex');
        const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = verificationExpires;
        user.lastVerificationEmailSent = now;
        await user.save();

        // Send login verification email
        emailSent = await sendLoginVerificationEmail(user.email, verificationToken, user.name || 'User');
      }

      return res.status(400).json({ 
        message: shouldSendEmail 
          ? (emailSent 
              ? "Please verify your email before logging in. We've sent a new verification link to your inbox."
              : "Please verify your email before logging in. There was an issue sending the verification email - please try the resend option.")
          : "Please verify your email before logging in. Check your inbox for the verification link (we limit emails to prevent spam).",
        emailVerificationRequired: true,
        newEmailSent: emailSent,
        rateLimited: !shouldSendEmail
      });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name || "",
        isEmailVerified: user.isEmailVerified,
      },
      isAdmin: isAdminEmail(user.email)
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

// Verify Email
router.get("/verify-email/:token", async (req, res) => {
  const { token } = req.params;

  try {
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        message: "Invalid or expired verification token" 
      });
    }

    // Mark email as verified
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    // Send welcome email
    await sendWelcomeEmail(user.email, user.name);

    // Generate JWT token for immediate login
    const jwtToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    // Prepare user data and admin status
    const userData = {
      _id: user._id,
      email: user.email,
      name: user.name || "",
      isEmailVerified: true,
    };
    const isAdmin = isAdminEmail(user.email);

    res.json({
      message: "Email verified successfully!",
      token: jwtToken,
      user: userData,
      isAdmin,
    });
  } catch (err) {
    console.error("Email verification error:", err);
    res.status(500).json({ message: "Email verification failed" });
  }
});

// Resend Verification Email
router.post("/resend-verification", async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    // Check rate limiting - only send email if last one was sent more than 2 minutes ago
    const now = new Date();
    const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
    
    if (user.lastVerificationEmailSent && user.lastVerificationEmailSent > twoMinutesAgo) {
      const timeLeft = Math.ceil((user.lastVerificationEmailSent.getTime() + 2 * 60 * 1000 - now.getTime()) / 1000);
      return res.status(429).json({ 
        message: `Please wait ${timeLeft} seconds before requesting another verification email.`,
        rateLimited: true,
        timeLeft: timeLeft
      });
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = verificationExpires;
    user.lastVerificationEmailSent = now;
    await user.save();

    // Send verification email
    const emailSent = await sendVerificationEmail(email, verificationToken, user.name || 'User');

    if (!emailSent) {
      return res.status(500).json({ message: "Failed to send verification email" });
    }

    res.json({
      message: "Verification email sent! Please check your inbox.",
      emailSent: true
    });
  } catch (err) {
    console.error("Resend verification error:", err);
    res.status(500).json({ message: "Failed to resend verification email" });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ message: 'If an account exists, a reset link has been sent.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const emailSent = await sendPasswordResetEmail(email, token, user.name || 'User');
    if (!emailSent) {
      console.warn('Failed to send password reset email to', email);
    }

    res.json({ message: 'If an account exists, a reset link has been sent.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Failed to process request' });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;

  try {
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    const hash = await bcrypt.hash(password, 10);
    user.password = hash;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. Please sign in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

export default router;
