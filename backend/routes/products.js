import express from "express";
import Business from "../models/Business.js";
import Product from "../models/Product.js";
import verifyToken from "../middleware/verifyToken.js";
import { getBusinessRole, canManageStock } from "./business.js";

const router = express.Router();

// Resolve the business for req.params.businessId and attach the caller's
// role. Used by the mutating routes below (create/update/delete).
const requireStockAccess = async (req, res, next) => {
  try {
    const business = await Business.findById(req.params.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!canManageStock(role)) {
      return res.status(403).json({ error: "You don't have permission to manage this business's stock" });
    }

    req.business = business;
    next();
  } catch (error) {
    console.error("Stock access check error:", error);
    res.status(500).json({ error: "Access check failed" });
  }
};

// GET /api/products/business/:businessId - public stock list for a business
router.get("/business/:businessId", async (req, res) => {
  try {
    const products = await Product.find({ business: req.params.businessId }).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// POST /api/products/business/:businessId - add a stock item
router.post("/business/:businessId", verifyToken, requireStockAccess, async (req, res) => {
  try {
    const { name, description, price, category, sizes, quantity, imageUrl, isAvailable } = req.body;
    if (!name) return res.status(400).json({ error: "name is required" });

    const product = await Product.create({
      business: req.params.businessId,
      name,
      description,
      price,
      category,
      sizes,
      quantity,
      imageUrl,
      isAvailable,
      createdBy: req.user.id,
    });

    res.status(201).json(product);
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ error: "Failed to create product" });
  }
});

// PUT /api/products/:productId - update a stock item
router.put("/:productId", verifyToken, async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const business = await Business.findById(product.business);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!canManageStock(role)) {
      return res.status(403).json({ error: "You don't have permission to manage this business's stock" });
    }

    const { name, description, price, category, sizes, quantity, imageUrl, isAvailable } = req.body;
    Object.assign(product, {
      name: name ?? product.name,
      description: description ?? product.description,
      price: price ?? product.price,
      category: category ?? product.category,
      sizes: sizes ?? product.sizes,
      quantity: quantity ?? product.quantity,
      imageUrl: imageUrl ?? product.imageUrl,
      isAvailable: isAvailable ?? product.isAvailable,
    });

    await product.save();
    res.json(product);
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ error: "Failed to update product" });
  }
});

// DELETE /api/products/:productId - remove a stock item
router.delete("/:productId", verifyToken, async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const business = await Business.findById(product.business);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!canManageStock(role)) {
      return res.status(403).json({ error: "You don't have permission to manage this business's stock" });
    }

    await product.deleteOne();
    res.json({ message: "Product deleted" });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

export default router;
