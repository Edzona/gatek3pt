import mongoose from "mongoose";

const rankingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  storeId: { type: mongoose.Schema.Types.ObjectId, ref: "Store", required: true },
  rank: { type: Number, required: true }, // e.g. 1–10
  note: { type: String },
});

export default mongoose.model("Ranking", rankingSchema);
