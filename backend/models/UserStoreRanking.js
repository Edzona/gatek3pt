import mongoose from "mongoose";

const userStoreRankingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    storeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true,
    },
    score: { type: Number, default: 1200 },
    lastDelta: { type: Number, default: 0 },
    comparisonsCount: { type: Number, default: 0 },
    lastComparedAt: { type: Date },
  },
  { timestamps: true }
);

userStoreRankingSchema.index({ userId: 1, storeId: 1 }, { unique: true });
userStoreRankingSchema.index({ userId: 1, score: -1 });

export default mongoose.model("UserStoreRanking", userStoreRankingSchema);
