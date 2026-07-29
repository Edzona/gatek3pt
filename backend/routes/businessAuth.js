import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import Business from "../models/Business.js";
import verifyToken from "../middleware/verifyToken.js";
import { sendVerificationEmail, sendBusinessVerificationEmail } from "../utils/emailService.js";

const router = express.Router();

const toObjectIdString = (value) => String(value);

const normalizeEmail = (email) => (email || "").trim().toLowerCase();

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const canManageBusiness = (business, userId) => {
  const id = toObjectIdString(userId);
  const isOwner = toObjectIdString(business.owner) === id;
  const isAdmin = (business.admins || []).some((adminId) => toObjectIdString(adminId) === id);
  return { isOwner, isAdmin, canManage: isOwner || isAdmin };
};

const businessPopulate = [
  { path: "owner", select: "_id name email avatarUrl" },
  { path: "admins", select: "_id name email avatarUrl" },
  { path: "store", select: "_id name address" },
];

router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("_id email name userType isEmailVerified businesses")
      .populate({
        path: "businesses",
        populate: businessPopulate,
      });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.userType !== "business") {
      return res.status(403).json({ message: "Not a business account" });
    }

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        userType: user.userType,
        isEmailVerified: user.isEmailVerified,
        businesses: user.businesses || [],
      },
    });
  } catch (error) {
    console.error("Business me error:", error);
    res.status(500).json({ message: "Failed to load business account" });
  }
});

router.put("/:businessId/profile", verifyToken, async (req, res) => {
  try {
    const { businessId } = req.params;
    const business = await Business.findById(businessId);

    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }

    const { canManage } = canManageBusiness(business, req.user.id);
    if (!canManage) {
      return res.status(403).json({ message: "You do not have permission to update this business" });
    }

    const updates = {};
    const editableFields = [
      "businessName",
      "businessEmail",
      "businessPhone",
      "businessType",
      "description",
      "website",
      "logoUrl",
      "coverImageUrl",
      "address",
      "city",
      "prefecture",
      "zipCode",
      "country",
      "isActive",
    ];

    editableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Backward compatibility with older frontend payload key.
    if (req.body.businessTag !== undefined && req.body.businessType === undefined) {
      updates.businessType = req.body.businessTag;
    }

    if (updates.businessEmail && normalizeEmail(updates.businessEmail) !== normalizeEmail(business.businessEmail)) {
      const emailInUse = await Business.findOne({
        businessEmail: updates.businessEmail,
        _id: { $ne: business._id },
      }).select("_id");

      if (emailInUse) {
        return res.status(400).json({ message: "Business email already in use" });
      }
    }

    Object.assign(business, updates, { updatedAt: new Date() });
    await business.save();

    const updatedBusiness = await Business.findById(business._id).populate(businessPopulate);
    res.json({ message: "Business profile updated", business: updatedBusiness });
  } catch (error) {
    console.error("Business profile update error:", error);
    res.status(500).json({ message: "Failed to update business profile" });
  }
});

router.post("/:businessId/admins", verifyToken, async (req, res) => {
  try {
    const { businessId } = req.params;
    const email = normalizeEmail(req.body?.email);

    if (!email) {
      return res.status(400).json({ message: "Admin email is required" });
    }

    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }

    const { isOwner } = canManageBusiness(business, req.user.id);
    if (!isOwner) {
      return res.status(403).json({ message: "Only the business owner can manage admins" });
    }

    const user = await User.findOne({
      email: new RegExp(`^${escapeRegex(email)}$`, "i"),
    }).select("_id name email adminBusinesses");
    if (!user) {
      return res.status(404).json({ message: "No user found with that email" });
    }

    if (toObjectIdString(user._id) === toObjectIdString(business.owner)) {
      return res.status(400).json({ message: "Owner already has full access" });
    }

    const alreadyAdmin = (business.admins || []).some(
      (adminId) => toObjectIdString(adminId) === toObjectIdString(user._id)
    );

    if (alreadyAdmin) {
      return res.status(400).json({ message: "User is already an admin for this business" });
    }

    business.admins.push(user._id);
    business.updatedAt = new Date();
    await business.save();

    const hasAdminBusiness = (user.adminBusinesses || []).some(
      (id) => toObjectIdString(id) === toObjectIdString(business._id)
    );
    if (!hasAdminBusiness) {
      user.adminBusinesses.push(business._id);
      await user.save();
    }

    const updatedBusiness = await Business.findById(business._id).populate(businessPopulate);
    res.json({ message: "Admin added", business: updatedBusiness });
  } catch (error) {
    console.error("Add business admin error:", error);
    res.status(500).json({ message: "Failed to add admin" });
  }
});

router.delete("/:businessId/admins/:adminUserId", verifyToken, async (req, res) => {
  try {
    const { businessId, adminUserId } = req.params;
    const business = await Business.findById(businessId);

    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }

    const { isOwner } = canManageBusiness(business, req.user.id);
    if (!isOwner) {
      return res.status(403).json({ message: "Only the business owner can manage admins" });
    }

    const exists = (business.admins || []).some(
      (adminId) => toObjectIdString(adminId) === toObjectIdString(adminUserId)
    );

    if (!exists) {
      return res.status(404).json({ message: "Admin not found for this business" });
    }

    business.admins = (business.admins || []).filter(
      (adminId) => toObjectIdString(adminId) !== toObjectIdString(adminUserId)
    );
    business.updatedAt = new Date();
    await business.save();

    await User.findByIdAndUpdate(adminUserId, {
      $pull: { adminBusinesses: business._id },
    });

    const updatedBusiness = await Business.findById(business._id).populate(businessPopulate);
    res.json({ message: "Admin removed", business: updatedBusiness });
  } catch (error) {
    console.error("Remove business admin error:", error);
    res.status(500).json({ message: "Failed to remove admin" });
  }
});

// POST /api/business/register - Create new business account (owner user + business)
router.post("/register", async (req, res) => {
  try {
    const { email, password, name, businessName, businessEmail, businessPhone, businessType } = req.body;

    // Validate input. Address/city are no longer collected here — the
    // business's physical location comes from claiming an existing Store
    // on the map after the account is verified (see routes/business.js).
    if (!email || !password || !name || !businessName || !businessEmail || !businessType) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    // Check if user email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email already in use" });
    }

    // Check if business email already exists
    const existingBusiness = await Business.findOne({ businessEmail });
    if (existingBusiness) {
      return res.status(400).json({ error: "Business email already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification tokens (random, matching auth.js convention)
    const userVerificationToken = crypto.randomBytes(32).toString("hex");
    const businessVerificationToken = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    // Create owner user account
    const user = new User({
      email,
      password: hashedPassword,
      name,
      userType: "business",
      isEmailVerified: false,
      emailVerificationToken: userVerificationToken,
      emailVerificationExpires: expires,
    });
    await user.save();

    // Create business account, linked to owner (no store claimed yet)
    const business = new Business({
      businessName,
      businessEmail,
      businessPhone,
      businessType,
      owner: user._id,
      isVerified: false,
      verificationToken: businessVerificationToken,
      verificationExpires: expires,
    });
    await business.save();

    // Link business to owner user
    user.businesses.push(business._id);
    await user.save();

    // Send verification emails (best-effort, non-fatal on failure)
    const userEmailSent = await sendVerificationEmail(email, userVerificationToken, name);
    const businessEmailSent = await sendBusinessVerificationEmail(businessEmail, businessVerificationToken, businessName);

    res.status(201).json({
      message: "Business account created! Check your email to verify your account and your business.",
      userId: user._id,
      businessId: business._id,
      userEmailSent,
      businessEmailSent,
    });
  } catch (error) {
    console.error("Business registration error:", error);
    res.status(500).json({ error: "Registration failed" });
  }
});

// POST /api/business/login - login as business owner (or admin)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).populate("businesses");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // check if user is a business account
    if (user.userType !== "business" || user.businesses.length === 0) {
      return res.status(403).json({ error: "Not a business account" });
    }

    if (!user.isEmailVerified) {
      // resend email verification (rate-limited)
      const now = new Date();
      if (!user.lastVerificationEmailSent || now - user.lastVerificationEmailSent > 2 * 60 * 1000) {
        await sendVerificationEmail(email, user.emailVerificationToken, user.name || "User");
        user.lastVerificationEmailSent = now;
        await user.save();
      }
      return res.status(403).json({ error: "Please verify your email before logging in" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        userType: user.userType,
        businesses: user.businesses,
      },
      isBusinessAccount: true,
    });
  } catch (error) {
    console.error("Business login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
});

// POST /api/business/verify-business/:token - Verify business account
router.post("/verify-business/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const business = await Business.findOne({
      verificationToken: token,
      verificationExpires: { $gt: Date.now() },
    });

    if (!business) {
      return res.status(400).json({ error: "Invalid or expired verification link" });
    }

    business.isVerified = true;
    business.verificationToken = undefined;
    business.verificationExpires = undefined;
    await business.save();

    res.json({ message: "Business verified successfully!", businessId: business._id });
  } catch (error) {
    console.error("Business verification error:", error);
    res.status(400).json({ error: "Invalid or expired verification link" });
  }
});

export default router;
