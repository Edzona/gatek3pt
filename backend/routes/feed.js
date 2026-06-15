import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import User from "../models/User.js";
import Review from "../models/Review.js";

const router = express.Router();

router.get("/", verifyToken, async (req, res) => {
  try {
    const scope = req.query.scope || "friends";
    const me = await User.findById(req.user.id).select("friends");
    if (!me) return res.status(404).json({ message: "User not found" });

    let filter = {};
    if (scope === "friends") {
      const ids = [req.user.id, ...(me.friends || [])];
      filter = { userId: { $in: ids } };
    }

    const reviews = await Review.find(filter)
      .populate("userId", "_id name avatarUrl location")
      .populate("storeId", "name address priceRange")
      .populate("comments.user", "name avatarUrl")
      .sort({ createdAt: -1 })
      .limit(30);

    res.json(reviews);
  } catch (err) {
    console.error("GET /feed error:", err);
    res.status(500).json({ message: "Failed to load feed" });
  }
});

export default router;
