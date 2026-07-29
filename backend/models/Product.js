import mongoose from "mongoose";

// Clothing stock item belonging to a Business. Managed by the owner, admins,
// or staff with the 'manager'/'stock_clerk' role (see Business.staff).
const ProductSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, min: 0 },
    category: {
      type: String,
      enum: ["Vintage", "Streetwear", "Luxury", "Sneakers", "Thrift", "Accessories", "Other"],
      default: "Other",
    },
    sizes: [{ type: String }],
    quantity: { type: Number, default: 0, min: 0 },
    imageUrl: { type: String },
    isAvailable: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Product", ProductSchema);
