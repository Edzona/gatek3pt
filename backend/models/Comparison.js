import mongoose from "mongoose";

const comparisonSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    winnerStoreId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    loserStoreId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    weight: { type: Number, default: 1 },
    context: {
      category: { type: String },
      priceLevel: { type: String },
      tags: [{ type: String }],
      timestamp: { type: Date, default: Date.now },
    },
  },
  { timestamps: true }
);

comparisonSchema.index({ userId: 1, "context.timestamp": -1 });

export default mongoose.model("Comparison", comparisonSchema);
