import express from "express";
import Review from "../models/Review.js";
import Store from "../models/Store.js";
import verifyToken from "../middleware/verifyToken.js";

const router = express.Router();

// 👤 Get all reviews by the logged-in user
router.get("/reviews", verifyToken, async (req, res) => {
  try {
    const reviews = await Review.find({ userId: req.user.id }).populate(
      "storeId",
      "name address priceRange"
    );
    res.json(reviews);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching user reviews" });
  }
});

export default router;
