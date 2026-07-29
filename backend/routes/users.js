import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import upload from "../middleware/upload.js";
import requireAdmin from "../middleware/requireAdmin.js";
import User from "../models/User.js";
import Review from "../models/Review.js";
import UserStoreRanking from "../models/UserStoreRanking.js";
import Comparison from "../models/Comparison.js";

const router = express.Router();

// 🧩 Get current user info (EXISTING - keep as is)
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("GET /me error:", err);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

// 🧩 Update display name (EXISTING - keep as is)
router.put("/me", verifyToken, async (req, res) => {
  try {
    const { name, bio, location, backgroundColor, backgroundImage } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, bio, location, backgroundColor, backgroundImage },
      { new: true }
    ).select("-password");

    res.json(user);
  } catch (err) {
    console.error("PUT /me error:", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// 🧩 Update avatar (EXISTING - keep as is)
router.put(
  "/me/avatar",
  verifyToken,
  upload.single("avatar"),
  async (req, res) => {
    try {
      if (!req.file?.path)
        return res.status(400).json({ message: "No image uploaded" });

      const user = await User.findByIdAndUpdate(
        req.user.id,
        { avatarUrl: req.file.path },
        { new: true }
      ).select("-password");

      res.json(user);
    } catch (err) {
      console.error("PUT /me/avatar error:", err);
      res.status(500).json({ message: "Failed to upload avatar" });
    }
  }
);

// 👥 Get all users (for browsing community)
router.get("/", verifyToken, async (req, res) => {
  try {
    const users = await User.find()
      .select("_id name email avatarUrl bio location createdAt friends role backgroundColor backgroundImage")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (err) {
    console.error("GET /users error:", err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

// 👤 Get current user's reviews
router.get("/me/reviews", verifyToken, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.user.id })
      .populate("userId", "_id name avatarUrl location")
      .populate("storeId", "name address priceRange")
      .populate("comments.user", "name avatarUrl")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    console.error("GET /users/me/reviews error:", err);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// 👤 Get specific user's profile
router.get("/:userId", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select(
      "_id name email avatarUrl bio location createdAt friends role backgroundColor backgroundImage"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("GET /users/:userId error:", err);
    res.status(500).json({ message: "Failed to fetch user" });
  }
});

// 📝 Get specific user's reviews
router.get("/:userId/reviews", verifyToken, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.params.userId })
      .populate("userId", "_id name avatarUrl location")
      .populate("storeId", "name address priceRange")
      .populate("comments.user", "name avatarUrl")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("GET /users/:userId/reviews error:", err);
    res.status(500).json({ message: "Failed to fetch user reviews" });
  }
});

// ============================================
// 🔐 Admin-only controls
// ============================================

// Update another user's profile or role
router.put("/:userId", verifyToken, requireAdmin, async (req, res) => {
  try {
    const { name, bio, location, role, avatarUrl, coverUrl, backgroundColor, backgroundImage } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (bio !== undefined) updates.bio = bio;
    if (location !== undefined) updates.location = location;
    if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;
    if (coverUrl !== undefined) updates.coverUrl = coverUrl;
    if (backgroundColor !== undefined) updates.backgroundColor = backgroundColor;
    if (backgroundImage !== undefined) updates.backgroundImage = backgroundImage;
    if (role !== undefined) {
      if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role provided" });
      }
      updates.role = role;
    }

    const user = await User.findByIdAndUpdate(req.params.userId, updates, {
      new: true,
    }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Admin PUT /users/:userId error:", err);
    res.status(500).json({ message: "Failed to update user" });
  }
});

// Delete user and their reviews
router.delete("/:userId", verifyToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await Promise.all([
      Review.deleteMany({ userId: req.params.userId }),
      UserStoreRanking.deleteMany({ userId: req.params.userId }),
      Comparison.deleteMany({ userId: req.params.userId }),
    ]);

    res.json({ message: "User and reviews removed" });
  } catch (err) {
    console.error("Admin DELETE /users/:userId error:", err);
    res.status(500).json({ message: "Failed to delete user" });
  }
});

export default router;
