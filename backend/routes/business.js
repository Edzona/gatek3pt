import express from "express";
import Business from "../models/Business.js";
import Store from "../models/Store.js";
import User from "../models/User.js";
import verifyToken from "../middleware/verifyToken.js";
import upload, { handleMulterError } from "../middleware/upload.js";

const router = express.Router();

// Given a business + userId, resolve the caller's role in that business.
// 'owner' and 'admin' are full-trust; 'manager' can manage stock + post to
// the feed; 'stock_clerk' can only manage stock. Returns null if unrelated.
export const getBusinessRole = (business, userId) => {
  const id = userId.toString();
  if (business.owner.toString() === id) return "owner";
  if (business.admins.some((a) => a.toString() === id)) return "admin";
  const staffEntry = business.staff?.find((s) => s.user.toString() === id);
  return staffEntry ? staffEntry.role : null;
};

export const canManageStock = (role) => ["owner", "admin", "manager", "stock_clerk"].includes(role);
export const canPostToFeed = (role) => ["owner", "admin", "manager"].includes(role);

// Middleware: Check if the logged-in user is related to this business at
// all (owner, admin, or staff) and attach the resolved role to req.
const checkBusinessAccess = async (req, res, next) => {
  try {
    const business = await Business.findById(req.params.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const role = getBusinessRole(business, req.user.id);
    if (!role) {
      return res.status(403).json({ error: "Not authorized" });
    }

    req.business = business;
    req.businessRole = role;
    req.isBusinessOwner = role === "owner";
    req.isBusinessAdmin = role === "owner" || role === "admin";
    next();
  } catch (error) {
    console.error("Business access check error:", error);
    res.status(500).json({ error: "Access check failed" });
  }
};

// GET /api/business/my-businesses - businesses owned or managed by the current user
router.get("/my-businesses", verifyToken, async (req, res) => {
  try {
    const businesses = await Business.find({
      $or: [
        { owner: req.user.id },
        { admins: req.user.id },
        { staff: { $elemMatch: { user: req.user.id } } },
      ],
    }).populate("store");

    const withRole = businesses.map((b) => ({
      ...b.toObject(),
      myRole: getBusinessRole(b, req.user.id),
    }));

    res.json(withRole);
  } catch (error) {
    console.error("Fetch businesses error:", error);
    res.status(500).json({ error: "Failed to fetch businesses" });
  }
});

// GET /api/business/claimed-stores - storeIds already linked to a business
// (used by the frontend map to grey out stores that can't be claimed)
router.get("/claimed-stores", async (req, res) => {
  try {
    const businesses = await Business.find({ store: { $ne: null } }).select("store");
    res.json(businesses.map((b) => (b.store._id ? b.store._id.toString() : b.store.toString())));
  } catch (error) {
    console.error("Fetch claimed stores error:", error);
    res.status(500).json({ error: "Failed to fetch claimed stores" });
  }
});

// GET /api/business/public - all businesses with their claimed stores (for discover page)
router.get("/public", async (req, res) => {
  try {
    const businesses = await Business.find({ store: { $ne: null } })
      .populate("store")
      .select("_id businessName store");
    res.json(businesses);
  } catch (error) {
    console.error("Fetch public businesses error:", error);
    res.status(500).json({ error: "Failed to fetch businesses" });
  }
});

// GET /api/business/:businessId - public business details
router.get("/:businessId", async (req, res) => {
  try {
    const business = await Business.findById(req.params.businessId)
      .populate("owner", "name email")
      .populate("staff.user", "name email avatarUrl")
      .populate("store");
    if (!business) return res.status(404).json({ error: "Business not found" });
    res.json(business);
  } catch (error) {
    console.error("Fetch business error:", error);
    res.status(500).json({ error: "Failed to fetch business" });
  }
});

// PUT /api/business/:businessId - update business (owner/admin only)
router.put("/:businessId", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessAdmin) {
      return res.status(403).json({ error: "Only the owner or an admin can update the business profile" });
    }

    const { businessName, description, website, logoUrl, coverImageUrl, address, city, prefecture, zipCode } = req.body;

    Object.assign(req.business, {
      businessName: businessName ?? req.business.businessName,
      description: description ?? req.business.description,
      website: website ?? req.business.website,
      logoUrl: logoUrl ?? req.business.logoUrl,
      coverImageUrl: coverImageUrl ?? req.business.coverImageUrl,
      address: address ?? req.business.address,
      city: city ?? req.business.city,
      prefecture: prefecture ?? req.business.prefecture,
      zipCode: zipCode ?? req.business.zipCode,
    });

    await req.business.save();
    res.json({ message: "Business updated", business: req.business });
  } catch (error) {
    console.error("Update business error:", error);
    res.status(500).json({ error: "Failed to update business" });
  }
});

// POST /api/business/:businessId/claim-store - link this business to an
// existing Store (one account per store; enforced by unique index on
// Business.store and the explicit check below).
router.post("/:businessId/claim-store", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessOwner) {
      return res.status(403).json({ error: "Only the owner can claim a store" });
    }

    const { storeId } = req.body;
    if (!storeId) {
      return res.status(400).json({ error: "storeId is required" });
    }

    if (req.business.store) {
      return res.status(400).json({ error: "This business is already linked to a store" });
    }

    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    const alreadyClaimed = await Business.findOne({ store: storeId });
    if (alreadyClaimed) {
      return res.status(409).json({ error: "This store has already been claimed by another business" });
    }

    req.business.store = storeId;
    await req.business.save();

    res.json({ message: "Store claimed", business: req.business });
  } catch (error) {
    console.error("Claim store error:", error);
    res.status(500).json({ error: "Failed to claim store" });
  }
});

// POST /api/business/:businessId/unclaim-store - unlink the business's store (owner only)
router.post("/:businessId/unclaim-store", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessOwner) {
      return res.status(403).json({ error: "Only the owner can unclaim a store" });
    }

    req.business.store = null;
    await req.business.save();

    res.json({ message: "Store unclaimed", business: req.business });
  } catch (error) {
    console.error("Unclaim store error:", error);
    res.status(500).json({ error: "Failed to unclaim store" });
  }
});

// POST /api/business/:businessId/add-admin - add an admin to the business (owner only)
router.post("/:businessId/add-admin", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessOwner) {
      return res.status(403).json({ error: "Only the owner can add admins" });
    }

    const { adminUserId } = req.body;
    if (!adminUserId) {
      return res.status(400).json({ error: "adminUserId is required" });
    }

    const alreadyAdmin = req.business.admins.some((id) => id.toString() === adminUserId);
    if (!alreadyAdmin) {
      req.business.admins.push(adminUserId);
      await req.business.save();
    }

    res.json({ message: "Admin added", business: req.business });
  } catch (error) {
    console.error("Add admin error:", error);
    res.status(500).json({ error: "Failed to add admin" });
  }
});

// POST /api/business/:businessId/upload-image - upload an image to Cloudinary
// (used for logo, cover, product photos, and post images). Any related
// role may upload; permission for what the image gets *attached to* is
// checked separately when the product/post/profile is actually saved.
router.post("/:businessId/upload-image", verifyToken, checkBusinessAccess, upload.single("image"), handleMulterError, async (req, res) => {
  try {
    console.log("Upload request received:", {
      hasFile: !!req.file,
      fileName: req.file?.originalname,
      fileSize: req.file?.size,
      mimeType: req.file?.mimetype,
      businessId: req.params.businessId,
    });

    if (!req.file) {
      console.error("No file in request");
      return res.status(400).json({ error: "No image uploaded" });
    }

    // CloudinaryStorage returns the URL in req.file.path or req.file.secure_url
    const url = req.file.path || req.file.secure_url;
    console.log("File object keys:", Object.keys(req.file));
    console.log("URL from file:", url);

    if (!url) {
      console.error("File uploaded but no URL found. Full file object:", JSON.stringify(req.file, null, 2));
      return res.status(500).json({ error: "Upload succeeded but no URL returned" });
    }

    console.log("Upload successful, URL:", url);
    res.json({ url });
  } catch (error) {
    console.error("Upload business image error:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ error: "Failed to upload image", details: error.message });
  }
});

// POST /api/business/:businessId/staff - add a work account (owner/admin only)
// Body: { email, role: 'manager' | 'stock_clerk' }. Looks the user up by
// email so the owner doesn't need to know a raw user ID.
router.post("/:businessId/staff", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessAdmin) {
      return res.status(403).json({ error: "Only the owner or an admin can add staff" });
    }

    const { email, role } = req.body;
    if (!email || !["manager", "stock_clerk"].includes(role)) {
      return res.status(400).json({ error: "email and a valid role ('manager' or 'stock_clerk') are required" });
    }

    const staffUser = await User.findOne({ email });
    if (!staffUser) {
      return res.status(404).json({ error: "No account found with that email" });
    }

    if (getBusinessRole(req.business, staffUser._id)) {
      return res.status(400).json({ error: "This user already has a role on this business" });
    }

    req.business.staff.push({ user: staffUser._id, role });
    await req.business.save();
    await req.business.populate("staff.user", "name email avatarUrl");

    res.json({ message: "Staff added", business: req.business });
  } catch (error) {
    console.error("Add staff error:", error);
    res.status(500).json({ error: "Failed to add staff" });
  }
});

// PUT /api/business/:businessId/staff/:userId - change a staff member's role (owner/admin only)
router.put("/:businessId/staff/:userId", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessAdmin) {
      return res.status(403).json({ error: "Only the owner or an admin can update staff" });
    }

    const { role } = req.body;
    if (!["manager", "stock_clerk"].includes(role)) {
      return res.status(400).json({ error: "A valid role ('manager' or 'stock_clerk') is required" });
    }

    const entry = req.business.staff.find((s) => s.user.toString() === req.params.userId);
    if (!entry) return res.status(404).json({ error: "Staff member not found" });

    entry.role = role;
    await req.business.save();

    res.json({ message: "Staff role updated", business: req.business });
  } catch (error) {
    console.error("Update staff error:", error);
    res.status(500).json({ error: "Failed to update staff" });
  }
});

// DELETE /api/business/:businessId/staff/:userId - remove a staff member (owner/admin only)
router.delete("/:businessId/staff/:userId", verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (!req.isBusinessAdmin) {
      return res.status(403).json({ error: "Only the owner or an admin can remove staff" });
    }

    req.business.staff = req.business.staff.filter((s) => s.user.toString() !== req.params.userId);
    await req.business.save();

    res.json({ message: "Staff removed", business: req.business });
  } catch (error) {
    console.error("Remove staff error:", error);
    res.status(500).json({ error: "Failed to remove staff" });
  }
});

export default router;
