import express from "express";
import Business from "../models/Business.js";
import BusinessPost from "../models/BusinessPost.js";
import verifyToken from "../middleware/verifyToken.js";
import { getBusinessRole, canPostToFeed } from "./business.js";

const router = express.Router();

// GET /api/business-posts/business/:businessId - public posts for a business
router.get("/business/:businessId", async (req, res) => {
  try {
    const posts = await BusinessPost.find({ business: req.params.businessId })
      .populate("author", "name avatarUrl")
      .populate("product", "name imageUrl price")
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    console.error("Fetch business posts error:", error);
    res.status(500).json({ error: "Failed to fetch posts" });
  }
});

// POST /api/business-posts/business/:businessId - create a post (owner/admin/manager only)
router.post("/business/:businessId", verifyToken, async (req, res) => {
  try {
    const business = await Business.findById(req.params.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!canPostToFeed(role)) {
      return res.status(403).json({ error: "You don't have permission to post for this business" });
    }

    const { caption, imageUrl, productId } = req.body;
    if (!caption && !imageUrl) {
      return res.status(400).json({ error: "caption or imageUrl is required" });
    }

    const post = await BusinessPost.create({
      business: business._id,
      author: req.user.id,
      caption,
      imageUrl,
      product: productId || undefined,
    });
    await post.populate("author", "name avatarUrl");
    await post.populate("product", "name imageUrl price");

    res.status(201).json(post);
  } catch (error) {
    console.error("Create business post error:", error);
    res.status(500).json({ error: "Failed to create post" });
  }
});

// DELETE /api/business-posts/:postId - remove a post (owner/admin/manager only)
router.delete("/:postId", verifyToken, async (req, res) => {
  try {
    const post = await BusinessPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const business = await Business.findById(post.business);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!canPostToFeed(role)) {
      return res.status(403).json({ error: "You don't have permission to delete this post" });
    }

    await post.deleteOne();
    res.json({ message: "Post deleted" });
  } catch (error) {
    console.error("Delete business post error:", error);
    res.status(500).json({ error: "Failed to delete post" });
  }
});

export default router;
