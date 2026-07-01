import mongoose from "mongoose";

export const REVIEW_PRICE_LEVELS = [
  "$",
  "$$",
  "$$$",
  "$$$$",
  "¥",
  "¥¥",
  "¥¥¥",
  "¥¥¥¥",
];

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
    favoriteItem: { type: String, trim: true },
    category: {
      type: String,
      enum: [
        "Vintage",
        "Streetwear",
        "Luxury",
        "Sneakers",
        "Thrift",
        "Archive",
        "Outdoor",
        "Accessories",
        "Other",
      ],
      default: "Other",
    },
    images: [{ type: String }],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    priceRange: {
      type: String,
      enum: REVIEW_PRICE_LEVELS,
      default: undefined,
    },
    comments: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, trim: true, maxlength: 500, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Review", reviewSchema);
