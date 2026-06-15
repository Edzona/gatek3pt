import User from "../models/User.js";

const isAdminEmail = (email) =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes((email || "").trim().toLowerCase());

export default async function requireAdmin(req, res, next) {
  try {
    if (req.user?.role === "admin" || isAdminEmail(req.user?.email)) {
      return next();
    }

    if (!req.user?.id) {
      return res.status(403).json({ message: "Admin privileges required" });
    }

    const user = await User.findById(req.user.id).select("role email");
    if (user && (user.role === "admin" || isAdminEmail(user.email))) {
      if (user.role !== "admin") {
        user.role = "admin";
        await user.save();
      }
      return next();
    }

    return res.status(403).json({ message: "Admin privileges required" });
  } catch (err) {
    console.error("requireAdmin error:", err);
    return res.status(500).json({ message: "Failed to verify admin" });
  }
}
