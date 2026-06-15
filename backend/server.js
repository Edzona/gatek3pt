import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.js";
import mapsRoutes from "./routes/maps.js";
import profileRoutes from "./routes/profile.js";
import reviewRoutes from "./routes/reviews.js";
import rankingRoutes from "./routes/rankings.js";
import userRoutes from "./routes/users.js";
import friendRoutes from "./routes/friends.js";
import feedRoutes from "./routes/feed.js";

import verifyToken from "./middleware/verifyToken.js";
// import storeRoutes from "./routes/store.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/reviews", reviewRoutes);
app.use("/api/rankings", rankingRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/feed", feedRoutes);

// ✅ Add profile route HERE, not in verifyToken.js
app.get("/api/profile", verifyToken, (req, res) => {
  res.json({ message: `Welcome user ${req.user.id}` });
});

app.use("/api/auth", authRoutes);
app.use("/api/maps", mapsRoutes);
app.use("/api/profile", profileRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error(err));

app.listen(4000, () => console.log("🚀 Server running on port 4000"));
