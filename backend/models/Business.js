import mongoose from 'mongoose';

const BusinessSchema = new mongoose.Schema({
    // Basic Info
    businessName: { type: String, required: true },
    businessEmail: { type: String, required: true, unique: true },
    businessPhone: { type: String, required: false },
    businessType: { type: String, enum: ['Vintage', 'Streetwear', 'Luxury', 'Sneakers', 'Thrift', 'Accessories', 'Other'], required: true },

    // Ownership
    owner: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Work accounts — staff members with limited permissions.
    // 'manager' can manage stock AND post to the business feed.
    // 'stock_clerk' can only manage stock.
    staff: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      role: { type: String, enum: ['manager', 'stock_clerk'], required: true },
    }],

    // Business Details
    description: { type: String },
    website: { type: String },
    logoUrl: { type: String },
    coverImageUrl: { type: String },

    // Address & Location (optional mailing address; the business's physical
    // location comes from the claimed `store` below)
    address: { type: String },
    city: { type: String },
    prefecture: { type: String },
    zipCode: { type: String },
    country: { type: String, default: 'Japan' },
    latitude: Number,
    longitude: Number,

    // Business Status
    isVerified: { type: Boolean, default: false },
    verificationToken: String,
    verificationExpires: Date,
    isActive: { type: Boolean, default: true },

    // Store Claim — one account per store. A business links to exactly one
    // existing Store by clicking it on the map (see /api/business/:id/claim-store).
    // The unique+sparse index prevents two businesses from claiming the same store.
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', default: null, unique: true, sparse: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('Business', BusinessSchema);