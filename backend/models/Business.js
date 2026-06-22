const mongoose = require('mongoose');

const BusinessSchema = new mongoose.Schema({
    // Basic Info
    businessName: { type: String, required: true },
    businessEmail: { type: String, required: true, unique: true },
    businessPhone: { type: String, required: false },
    businessTag: { type: String, enum: ['Vintage', 'Streetwear', 'Luxury', 'Sneakers', 'Thrift', 'Accessories'], required: false },

    // Ownership
    owner: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Business Details
    description: { type: String },
    website: { type: String },
    logoUrl: { type: String },
    coverImageUrl: { type: String },

    // Address & Location
    address: { type: String, required: true },
    city: { type: String, required: true },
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

    // Metadata
    stores: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Store' }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Business', BusinessSchema);