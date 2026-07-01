# Business Account Implementation (Status: ✅ Implemented)

This document originally described a proposed plan for business accounts. It
has since been implemented and updated below to reflect the actual code in
this repo. All backend files use ES modules (`import`/`export`) to match the
rest of `backend/` (see `backend/package.json` → `"type": "module"`).

**Key model:** one account per store. A `Business` doesn't type in its own
address at signup — it registers, verifies, then *claims* exactly one
existing `Store` by clicking it on the map. `Business.store` has a unique
index so no two businesses can claim the same store.

**Business Dashboard:** A full-featured dashboard at `/business/dashboard` with
tabbed navigation for Overview, Stock, Posts, Team, and Profile customization.
Supports role-based access control (owner, admin, manager, stock_clerk).

## Files

**Backend**
- `backend/models/Business.js` — Business schema; single `store` ref (unique, sparse), `staff` array for work accounts.
- `backend/models/User.js` — has `businesses`, `adminBusinesses`, `userType`.
- `backend/models/Product.js` — Clothing stock items for businesses.
- `backend/models/BusinessPost.js` — Posts published by businesses to their public feed.
- `backend/routes/businessAuth.js` — register / login / verify-business.
- `backend/routes/business.js` — claim/unclaim store, CRUD, admin management, staff management, image upload.
- `backend/routes/products.js` — CRUD for business stock with role-based access control.
- `backend/routes/businessPosts.js` — Create/delete business posts with role-based access control.
- `backend/utils/emailService.js` — added `sendBusinessVerificationEmail`.
- `backend/server.js` — mounts all routers at `/api/business`.

**Frontend**
- `frontend/src/app/register/page.tsx` — single signup form with an
  **Account Type** dropdown (Individual / Business) that reveals business
  fields inline; posts to `/auth/register` or `/business/register` accordingly.
- `frontend/src/app/register-business/page.tsx` — legacy route, now just
  redirects to `/register` (old bookmarks still work).
- `frontend/src/app/login-business/page.tsx` — business login form; redirects
  to `/claim-store` if the business hasn't claimed a store yet, else `/business/dashboard`.
- `frontend/src/app/claim-store/page.tsx` — map-based store claiming UI; redirects to `/business/dashboard` if store already claimed.
- `frontend/src/app/verify-business/[token]/page.tsx` — verification landing page.
- `frontend/src/app/business/dashboard/page.tsx` — main business dashboard with tabbed navigation (Overview, Stock, Posts, Team, Profile).
- `frontend/src/app/business/[id]/page.tsx` — public-facing business profile page.
- `frontend/src/components/map/StoreMap.tsx` — added `claimedStoreIds`,
  `onClaimStore`, `claimingStoreId` props for claim-mode markers/popups.
- `frontend/src/components/layout/NavBar.tsx` — business-aware navigation with conditional links and active tab highlighting.
- `frontend/src/components/business/permissions.ts` — RBAC helper functions (`canManageStock`, `canPostToFeed`, `canManageTeamAndProfile`).
- `frontend/src/components/business/OverviewTab.tsx` — Business overview with stats and store info.
- `frontend/src/components/business/StockTab.tsx` — Product inventory management (add/edit/delete).
- `frontend/src/components/business/PostsTab.tsx` — Business post creation and deletion.
- `frontend/src/components/business/TeamTab.tsx` — Staff management (add/update role/remove).
- `frontend/src/components/business/ProfileTab.tsx` — Business profile customization (logo, cover, description, website).
- `frontend/src/lib/types.ts` — added `BusinessRole`, `BusinessStaffEntry`, `Product`, `BusinessPost` types; updated `Business` with `staff` and `myRole`.
- `frontend/src/lib/api.ts` — added `uploadBusinessImage` helper; improved `apiError` handling.

## API Endpoints (mounted at `/api/business`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/business/register` | none | Create owner `User` (`userType: 'business'`) + `Business` (no store yet), send 2 verification emails |
| POST | `/api/business/login` | none | Login as business owner; requires verified email and `userType === 'business'` |
| POST | `/api/business/verify-business/:token` | none | Verify the business's email (separate from the owner's own email verification) |
| GET | `/api/business/my-businesses` | JWT | Businesses owned or administered by the current user |
| GET | `/api/business/claimed-stores` | none | Array of `storeId`s already claimed by any business (map greys these out) |
| GET | `/api/business/:businessId` | none | Public business profile |
| PUT | `/api/business/:businessId` | JWT, owner/admin | Update business profile fields |
| POST | `/api/business/:businessId/claim-store` | JWT, owner only | Body `{ storeId }` — link this business to an existing `Store` (fails if already claimed by anyone, including self) |
| POST | `/api/business/:businessId/unclaim-store` | JWT, owner only | Unlink the business's store |
| POST | `/api/business/:businessId/add-admin` | JWT, owner only | Add another user as a business admin |

Owner-email verification reuses `auth.js`'s flow (`emailVerificationToken` on
`User`, `/verify-email/:token`). Business-email verification is separate
(`verificationToken` on `Business`, `/verify-business/:token`), since the
business email and the owner's personal email can differ.

## Business Model (`backend/models/Business.js`)
```js
businessName, businessEmail (unique), businessPhone, businessType (enum:
Vintage/Streetwear/Luxury/Sneakers/Thrift/Accessories/Other, required),
owner (User ref, required), admins ([User ref]),
description, website, logoUrl, coverImageUrl,
address, city, prefecture, zipCode, country, latitude, longitude  // optional mailing address
isVerified, verificationToken, verificationExpires, isActive,
store (Store ref, unique, sparse, default null)  // one account per store
```
`businessType` replaces the earlier `businessTag` field so the registration
route's validation matches the schema. `address`/`city` are optional and no
longer collected at registration — a business's physical location comes from
the `Store` document it claims. The old `stores` array (many-to-many) was
replaced with a single `store` ref (one-to-one) with a unique+sparse index,
enforcing one business account per store.

## User Model additions (`backend/models/User.js`)
```js
businesses: [Business ref]       // businesses this user owns
adminBusinesses: [Business ref]  // businesses this user administers
userType: 'individual' | 'business'
```

## Frontend Flow
1. `/register` — one form for both account types. An **Account Type**
   dropdown toggles extra business fields (business name/email/phone/type).
   Individual submits post to `/auth/register`; business submits post to
   `/business/register`. On success shows a "check your inbox" screen (for
   business accounts, two emails are sent: owner verification via the
   existing `/verify-email/[token]` page, business verification via
   `/verify-business/[token]`).
2. `/login-business` — posts to `/business/login`; on success calls
   `useAuthStore.setAuth(user, token, false)`, then redirects to
   `/claim-store` if `businesses[0].store` is falsy, else `/discover`.
3. `/claim-store` — renders `StoreMap` in claim mode: search/nearby fetch
   stores from the existing `/maps/search` and `/maps/nearby` endpoints,
   `/business/claimed-stores` marks stores already taken (greyed out,
   unclickable), and clicking an unclaimed store's popup button calls
   `POST /business/:businessId/claim-store`. On success the store becomes the
   business's permanent location and the user is redirected to `/store/:id`.
4. `NavBar` hides itself on `/login-business`, `/register-business`, and
   `/verify-business/*` (via existing `startsWith("/login")`/`"/register"`
   checks, plus an explicit `/verify-business` check). `/claim-store` shows
   the nav bar normally since it's a logged-in flow.

## Bugs Fixed From The Original Plan
- `businessAuth.js` imported `Business` from `../middleware/verifyToken`
  instead of `../models/Business`.
- `user.business.push(...)` used the wrong field name; the `User` schema
  defines `businesses` (plural).
- JWTs were signed with `{ userId }`, but `verifyToken.js` middleware reads
  `decoded.id`. All business tokens now sign `{ id: user._id }`.
- Routes were declared with a redundant `/business` prefix (e.g.
  `router.post('/business/register', ...)`) while also being mounted at
  `/api/business`, which would have produced `/api/business/business/register`.
  Routes are now declared relative (`/register`, `/login`, etc.).
- `businessAuth.js`/`business.js` used CommonJS (`require`/`module.exports`)
  in a project configured for ES modules (`"type": "module"`), which would
  crash Node at import time. Rewritten with `import`/`export default`.
- Registration validated a required `businessType` field, but the schema
  only defined `businessTag` — renamed the schema field to `businessType`
  and made it required to match validation.
- The router was never imported/mounted in `server.js`.
- `sendEmail(...)` was called as a generic function, but `emailService.js`
  only exports named helpers (`sendVerificationEmail`, etc.). Now uses
  `sendVerificationEmail` for the owner and a new
  `sendBusinessVerificationEmail` for the business.

## Not Yet Implemented
- Business dashboard UI (edit business profile, view analytics for the claimed store).
- UI for adding business admins / listing "my businesses" (the `/my-businesses`
  and `/add-admin` endpoints exist but have no frontend yet).
- Ability to switch/re-claim a different store after unclaiming (`/unclaim-store`
  endpoint exists but has no UI trigger yet).

## Original Planning Notes (superseded, kept for reference)
I'll explore your app's current architecture to understand how to add business account creation. Let me start by examining the codebase structure:
Based on your current architecture, here's how to add business account creation functionality:

High-Level Architecture
Your app currently has:

✅ Individual user accounts with verification
✅ Admin role system
✅ JWT authentication
To add businesses, you need:

New Business model (MongoDB schema)
Business ownership tracking (link users to businesses)
Business signup flow (new frontend form + backend route)
Business dashboard (manage stores, analytics)
Role system upgrade (business owner, business admin, etc.)

Implementation Plan
Step 1: Create Business Model
Create gatek3pt/backend/models/Business.js:
const mongoose = require('mongoose');

const BusinessSchema = new mongoose.Schema({
  // Basic Info
  businessName: { type: String, required: true },
  businessEmail: { type: String, required: true, unique: true },
  businessPhone: { type: String, required: true },
  businessType: { type: String, enum: ['restaurant', 'retail', 'service', 'other'], required: true },
  
  // Ownership
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Additional business admins
  
  // Business Details
  description: { type: String },
  website: { type: String },
  logoUrl: { type: String },
  coverImageUrl: { type: String },
  
  // Address & Location
  address: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String },
  zipCode: { type: String },
  country: { type: String, default: 'USA' },
  latitude: Number,
  longitude: Number,
  
  // Business Status
  isVerified: { type: Boolean, default: false },
  verificationToken: String,
  verificationExpires: Date,
  isActive: { type: Boolean, default: true },
  
  // Metadata
  stores: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Store' }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Business', BusinessSchema);



Step 2: Update User Model
Add business reference to User.js:
// Add these fields to the UserSchema:
businesses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Business' }], // Businesses user owns
adminBusinesses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Business' }], // Businesses user manages
userType: { type: String, enum: ['individual', 'business'], default: 'individual' }


Step 3: Create Business Auth Route
Create gatek3pt/backend/routes/businessAuth.js:
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Business = require('../models/Business');
const verifyToken = require('../middleware/verifyToken');
const sendEmail = require('../utils/emailService');

// POST /business/register - Create new business account
router.post('/business/register', async (req, res) => {
  try {
    const { email, password, name, businessName, businessEmail, businessPhone, businessType, address, city } = req.body;

    // Validate input
    if (!email || !password || !name || !businessName || !businessEmail || !businessPhone || !businessType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Check if business email already exists
    const existingBusiness = await Business.findOne({ businessEmail });
    if (existingBusiness) {
      return res.status(400).json({ error: 'Business email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user account
    const user = new User({
      email,
      password: hashedPassword,
      name,
      userType: 'business',
      isEmailVerified: false
    });

    // Generate verification token
    const verificationToken = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await user.save();

    // Create business account
    const business = new Business({
      businessName,
      businessEmail,
      businessPhone,
      businessType,
      address,
      city,
      owner: user._id,
      isVerified: false
    });

    const businessVerificationToken = jwt.sign({ businessId: business._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    business.verificationToken = businessVerificationToken;
    business.verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await business.save();

    // Link business to user
    user.businesses.push(business._id);
    await user.save();

    // Send verification emails
    const verifyUserLink = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
    const verifyBusinessLink = `${process.env.FRONTEND_URL}/verify-business/${businessVerificationToken}`;

    await sendEmail({
      to: email,
      subject: 'Verify Your Account',
      html: `Click here to verify: <a href="${verifyUserLink}">${verifyUserLink}</a>`
    });

    await sendEmail({
      to: businessEmail,
      subject: 'Verify Your Business',
      html: `Click here to verify: <a href="${verifyBusinessLink}">${verifyBusinessLink}</a>`
    });

    res.status(201).json({
      message: 'Business account created! Check your email to verify.',
      userId: user._id,
      businessId: business._id
    });
  } catch (error) {
    console.error('Business registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /business/login - Login as business owner
router.post('/business/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).populate('businesses');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is a business account
    if (user.userType !== 'business' || user.businesses.length === 0) {
      return res.status(403).json({ error: 'Not a business account' });
    }

    if (!user.isEmailVerified) {
      // Resend verification (rate-limited)
      const now = new Date();
      if (!user.lastVerificationEmailSent || now - user.lastVerificationEmailSent > 2 * 60 * 1000) {
        await sendEmail({
          to: email,
          subject: 'Verify Your Account',
          html: `Click here to verify: <a href="${process.env.FRONTEND_URL}/verify-email/${user.emailVerificationToken}">Verify</a>`
        });
        user.lastVerificationEmailSent = now;
        await user.save();
      }
      return res.status(403).json({ error: 'Please verify your email before logging in' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        userType: user.userType,
        businesses: user.businesses
      },
      isBusinessAccount: true
    });
  } catch (error) {
    console.error('Business login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /business/verify-business/:token - Verify business account
router.post('/business/verify-business/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const business = await Business.findById(decoded.businessId);
    if (!business) return res.status(404).json({ error: 'Business not found' });

    business.isVerified = true;
    business.verificationToken = undefined;
    business.verificationExpires = undefined;
    await business.save();

    res.json({ message: 'Business verified successfully!' });
  } catch (error) {
    console.error('Business verification error:', error);
    res.status(400).json({ error: 'Invalid or expired verification link' });
  }
});

module.exports = router;



Step 4: Add Business Routes
Create gatek3pt/backend/routes/business.js:
const express = require('express');
const router = express.Router();
const Business = require('../models/Business');
const verifyToken = require('../middleware/verifyToken');

// Middleware: Check if user owns/manages this business
const checkBusinessAccess = async (req, res, next) => {
  try {
    const business = await Business.findById(req.params.businessId);
    if (!business) return res.status(404).json({ error: 'Business not found' });

    const isOwner = business.owner.toString() === req.user.id;
    const isAdmin = business.admins.includes(req.user.id);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    req.business = business;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Access check failed' });
  }
};

// GET /business/my-businesses - Get all businesses owned by user
router.get('/my-businesses', verifyToken, async (req, res) => {
  try {
    const businesses = await Business.find({
      $or: [{ owner: req.user.id }, { admins: req.user.id }]
    });
    res.json(businesses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch businesses' });
  }
});

// GET /business/:businessId - Get business details
router.get('/:businessId', async (req, res) => {
  try {
    const business = await Business.findById(req.params.businessId).populate('owner', 'name email');
    if (!business) return res.status(404).json({ error: 'Business not found' });
    res.json(business);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch business' });
  }
});

// PUT /business/:businessId - Update business (owner/admin only)
router.put('/:businessId', verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    const { businessName, description, website, logoUrl, address, city, state, zipCode } = req.body;

    Object.assign(req.business, {
      businessName: businessName || req.business.businessName,
      description: description || req.business.description,
      website: website || req.business.website,
      logoUrl: logoUrl || req.business.logoUrl,
      address: address || req.business.address,
      city: city || req.business.city,
      state: state || req.business.state,
      zipCode: zipCode || req.business.zipCode
    });

    await req.business.save();
    res.json({ message: 'Business updated', business: req.business });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update business' });
  }
});

// POST /business/:businessId/add-admin - Add admin to business
router.post('/:businessId/add-admin', verifyToken, checkBusinessAccess, async (req, res) => {
  try {
    if (req.business.owner.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Only owner can add admins' });
    }

    const { adminUserId } = req.body;
    if (!req.business.admins.includes(adminUserId)) {
      req.business.admins.push(adminUserId);
      await req.business.save();
    }

    res.json({ message: 'Admin added', business: req.business });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add admin' });
  }
});

module.exports = router;



Step 5: Frontend Business Signup Form
Create gatek3pt/frontend/src/app/register-business/page.tsx:
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterBusiness() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    businessEmail: '',
    businessPhone: '',
    businessType: 'restaurant',
    address: '',
    city: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/business/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Registration failed');
        return;
      }

      // Show success message and redirect
      alert('Business account created! Check your email to verify.');
      router.push('/login');
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Create Business Account</h1>
        <p className="text-gray-600 mb-6">Register your business and start managing stores</p>

        {error && <div className="bg-red-50 text-red-700 p-3 rounded mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Owner Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Full Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Business Info */}
          <hr className="my-4" />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
            <input
              type="text"
              name="businessName"
              value={formData.businessName}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Email</label>
            <input
              type="email"
              name="businessEmail"
              value={formData.businessEmail}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Phone</label>
            <input
              type="tel"
              name="businessPhone"
              value={formData.businessPhone}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Type</label>
            <select
              name="businessType"
              value={formData.businessType}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="restaurant">Restaurant</option>
              <option value="retail">Retail</option>
              <option value="service">Service</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition"
          >
            {loading ? 'Creating Account...' : 'Create Business Account'}
          </button>
        </form>

        <p className="text-center mt-4 text-gray-600">
          Already have an account?{' '}
          <Link href="/login" className="text-blue-600 hover:underline font-semibold">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}



Step 6: Wire Everything Up
Add to server.js:
// Near the top with other imports
const businessAuthRoutes = require('./routes/businessAuth');
const businessRoutes = require('./routes/business');

// After other route mounts
app.use('/api/business', businessAuthRoutes);
app.use('/api/business', businessAuthRoutes);



What You Get
✅ Business owner registration with email verification
✅ Separate business login
✅ Business profile management
✅ Multi-admin support (owner can add admins)
✅ Business-to-stores relationship (ready for store management)
✅ User type distinction (individual vs business)

