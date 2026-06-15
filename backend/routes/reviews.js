import express from "express";
import Review, { REVIEW_PRICE_LEVELS } from "../models/Review.js";
import Store from "../models/Store.js";
import UserStoreRanking from "../models/UserStoreRanking.js";
import verifyToken from "../middleware/verifyToken.js";
import upload from "../middleware/upload.js"; // ✅ Cloudinary-based middleware
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();
const DEFAULT_RANKING_SCORE = 1200;
const VALID_PRICE_LEVELS = new Set(REVIEW_PRICE_LEVELS);

const hasPriceValue = (value) =>
  value !== undefined && value !== null && String(value).trim() !== "";

const sanitizePriceRange = (value) => {
  if (!hasPriceValue(value)) return undefined;
  const formatted = String(value).trim();
  return VALID_PRICE_LEVELS.has(formatted) ? formatted : undefined;
};

const determineInitialRankingScore = async (userId) => {
  const scores = await UserStoreRanking.find({ userId })
    .sort({ score: 1 })
    .select("score")
    .lean();
  if (!scores.length) return DEFAULT_RANKING_SCORE;
  const mid = Math.floor(scores.length / 2);
  if (scores.length % 2 === 0) {
    return Math.round((scores[mid - 1].score + scores[mid].score) / 2);
  }
  return scores[mid].score;
};

// ✅ Admin: fetch every review across the platform
router.get("/", verifyToken, requireAdmin, async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("userId", "name email avatarUrl")
      .populate("storeId", "name address category priceRange")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    console.error("❌ Error fetching all reviews:", err);
    res.status(500).json({ message: "Failed to load reviews" });
  }
});

// ✅ Create new review (with Cloudinary image uploads)
router.post("/", verifyToken, upload.array("images", 5), async (req, res) => {
  try {
    const { storeId, rating, comment, category, favoriteItem, priceRange } = req.body;
    const parsedRating = Number(rating);
    if (!storeId || Number.isNaN(parsedRating)) {
      return res.status(400).json({ message: "Store and rating are required" });
    }

    const normalizedPriceRange = sanitizePriceRange(priceRange);
    if (hasPriceValue(priceRange) && !normalizedPriceRange) {
      return res.status(400).json({ message: "Invalid price range selection" });
    }

    const existingReview = await Review.findOne({
      storeId,
      userId: req.user.id,
    });
    if (existingReview) {
      return res
        .status(400)
        .json({ message: "You have already reviewed this store." });
    }

    // Cloudinary automatically provides public URLs in `req.files`
    const imageUrls = req.files ? req.files.map((file) => file.path) : [];

    // Create new review
    const review = new Review({
      storeId,
      userId: req.user.id,
      rating: parsedRating,
      comment,
      category,
      favoriteItem,
      images: imageUrls, // ✅ save image URLs
      priceRange: normalizedPriceRange,
    });

    await review.save();

    // ✅ Update store category and average rating
    await Store.findByIdAndUpdate(storeId, { category });
    const reviews = await Review.find({ storeId });
    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await Store.findByIdAndUpdate(storeId, { rating: avgRating });

    const existingRanking = await UserStoreRanking.findOne({
      userId: req.user.id,
      storeId,
    });
    if (!existingRanking) {
      const initialScore = await determineInitialRankingScore(req.user.id);
      await UserStoreRanking.create({
        userId: req.user.id,
        storeId,
        score: initialScore,
        comparisonsCount: 0,
        lastDelta: 0,
      });
    }

    res.json({ message: "Review saved with Cloudinary images!" });
  } catch (err) {
    console.error("❌ Error saving review:", err);
    res.status(500).json({ message: "Failed to save review" });
  }
});

// ✅ Get reviews for a store
router.get("/:storeId", async (req, res) => {
  try {
    const reviews = await Review.find({ storeId: req.params.storeId })
      // ⬇️ include name (and avatar if you have it)
      .populate("userId", "name email avatarUrl")
      .populate("comments.user", "name avatarUrl");
    res.json(reviews);
  } catch (err) {
    console.error("❌ Error fetching reviews:", err);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// 🗑️ Delete review (only if it's the user's own)
router.put("/:reviewId", verifyToken, upload.array("images", 5), async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const isOwner = review.userId.toString() === req.user.id;
    const isAdmin = req.user?.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const { rating, comment, category, favoriteItem, removeImages, priceRange } = req.body;
    if (rating !== undefined) {
      const parsed = Number(rating);
      if (Number.isNaN(parsed)) {
        return res.status(400).json({ message: "Rating must be a number" });
      }
      review.rating = parsed;
    }
    if (comment !== undefined) review.comment = comment;
    if (category) review.category = category;
    if (favoriteItem !== undefined) review.favoriteItem = favoriteItem;
    if (Object.prototype.hasOwnProperty.call(req.body, "priceRange")) {
      if (!hasPriceValue(priceRange)) {
        review.priceRange = undefined;
      } else {
        const normalized = sanitizePriceRange(priceRange);
        if (!normalized) {
          return res.status(400).json({ message: "Invalid price range selection" });
        }
        review.priceRange = normalized;
      }
    }
    let removeList = [];
    if (removeImages) {
      try {
        removeList = Array.isArray(removeImages)
          ? removeImages
          : JSON.parse(removeImages);
      } catch {
        removeList = [];
      }
    }
    if (removeList.length) {
      review.images = review.images.filter((img) => !removeList.includes(img));
    }
    if (req.files?.length) {
      const newImageUrls = req.files.map((file) => file.path);
      review.images.push(...newImageUrls);
    }

    await review.save();

    if (rating !== undefined) {
      const reviews = await Review.find({ storeId: review.storeId });
      const avgRating =
        reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
      await Store.findByIdAndUpdate(review.storeId, { rating: avgRating });
    }

    res.json(review);
  } catch (err) {
    console.error("❌ Error updating review:", err);
    res.status(500).json({ message: "Failed to update review" });
  }
});

router.delete("/:reviewId", verifyToken, async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    const isOwner = review.userId.toString() === req.user.id;
    const isAdmin = req.user?.role === "admin";

    if (!isOwner && !isAdmin)
      return res.status(403).json({ message: "Not authorized" });

    const { storeId, userId } = review;

    await Promise.all([
      review.deleteOne(),
      UserStoreRanking.deleteOne({
        userId,
        storeId,
      }),
    ]);

    const remaining = await Review.find({ storeId });
    if (remaining.length) {
      const avgRating =
        remaining.reduce((sum, r) => sum + r.rating, 0) / remaining.length;
      await Store.findByIdAndUpdate(storeId, { rating: avgRating });
    } else {
      await Store.findByIdAndUpdate(storeId, { rating: 0 });
    }

    res.json({ message: "Review deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting review:", err);
    res.status(500).json({ message: "Failed to delete review" });
  }
});

router.post("/:reviewId/like", verifyToken, async (req, res) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });
    review.likes = review.likes || [];

    const userId = req.user.id;
    const alreadyLiked = review.likes.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      review.likes = review.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      review.likes.push(userId);
    }

    await review.save();

    res.json({
      liked: !alreadyLiked,
      likesCount: review.likes.length,
      likes: review.likes,
    });
  } catch (err) {
    console.error("❌ Error toggling like:", err);
    res.status(500).json({ message: "Failed to update like" });
  }
});

router.post("/:reviewId/comments", verifyToken, async (req, res) => {
  try {
    const text = req.body?.text?.trim();
    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });
    review.comments = review.comments || [];

    review.comments.push({
      user: req.user.id,
      text,
      createdAt: new Date(),
    });

    await review.save();
    await review.populate("comments.user", "name avatarUrl");

    const comment = review.comments[review.comments.length - 1];
    res.status(201).json({ comment });
  } catch (err) {
    console.error("❌ Error adding comment:", err);
    res.status(500).json({ message: "Failed to add comment" });
  }
});

export default router;
