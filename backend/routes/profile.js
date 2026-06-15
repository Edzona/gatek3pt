import express from "express";
import verifyToken from "../middleware/verifyToken.js";

const router = express.Router();

// Example profile route
router.get("/", verifyToken, (req, res) => {
  res.json({ message: `Welcome user ${req.user.id}` });
});

export default router; // ✅ this line fixes your error
