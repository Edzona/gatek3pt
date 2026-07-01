import mongoose from "mongoose";

// A post published by a Business to its public profile/feed. Only the
// owner, admins, or staff with the 'manager' role may create these
// (see Business.staff and routes/businessPosts.js).
const BusinessPostSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    caption: { type: String, trim: true, maxlength: 500 },
    imageUrl: { type: String },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

export default mongoose.model("BusinessPost", BusinessPostSchema);
