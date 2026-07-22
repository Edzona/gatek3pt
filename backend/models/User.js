// backend/models/User.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    name: { type: String, default: "New User", trim: true },
    avatarUrl: { type: String, default: "" },
    bio: { type: String, default: "", trim: true, maxlength: 280 },
    location: { type: String, default: "", trim: true, maxlength: 120 },
    coverUrl: { type: String, default: "" },
    backgroundColor: { type: String, default: "" },
    backgroundImage: { type: String, default: "" },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    emailVerificationExpires: { type: Date },
    lastVerificationEmailSent: { type: Date },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },

    businesses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Business' }],    // businesses owned by user
    adminBusinesses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Business' }],   // businesses managed by user
    userType: { type: String, enum: ['individual', 'business'], default: 'individual' }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
