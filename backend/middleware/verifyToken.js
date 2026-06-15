import jwt from "jsonwebtoken";
import User from "../models/User.js";

const isAdminEmail = (email) =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes((email || "").trim().toLowerCase());

export default async function verifyToken(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("role name email");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    let role = user.role || decoded.role || "user";
    if (isAdminEmail(user.email) && role !== "admin") {
      role = "admin";
      user.role = "admin";
      await user.save();
    }

    req.user = {
      id: decoded.id,
      role,
      email: user.email,
      name: user.name,
    };
    next();
  } catch (err) {
    console.error("verifyToken error:", err);
    res.status(403).json({ message: "Invalid token" });
  }
}
