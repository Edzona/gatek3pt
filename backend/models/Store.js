import mongoose from "mongoose";

const StoreSchema = new mongoose.Schema({
  name: String,
  address: String,
  rating: Number,
  category: { type: String, default: "Other" },
  latitude: Number,
  longitude: Number,
  priceRange: {
    type: String,
    enum: [
      "Free",
      "$",
      "$$",
      "$$$",
      "$$$$",
      "¥",
      "¥¥",
      "¥¥¥",
      "¥¥¥¥",
      "Unknown",
    ],
    default: "Unknown",
  },
  tags: [{ type: String }],
  googleTypes: [{ type: String }],
});

export default mongoose.model("Store", StoreSchema);
