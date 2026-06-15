import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

const router = express.Router();

// helpers
const sanitizeUser = (user) =>
  user && {
    _id: user._id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    location: user.location,
  };

router.get("/", verifyToken, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).populate(
      "friends",
      "_id name email avatarUrl location"
    );
    if (!me) return res.status(404).json({ message: "User not found" });
    res.json(me.friends.map(sanitizeUser));
  } catch (err) {
    console.error("GET friends error:", err);
    res.status(500).json({ message: "Failed to load friends" });
  }
});

router.get("/relationships", verifyToken, async (req, res) => {
  try {
    const [me, incoming, outgoing] = await Promise.all([
      User.findById(req.user.id).select("friends"),
      FriendRequest.find({ toUser: req.user.id, status: "pending" }).populate(
        "fromUser",
        "_id name email avatarUrl location"
      ),
      FriendRequest.find({
        fromUser: req.user.id,
        status: "pending",
      }).populate("toUser", "_id name email avatarUrl location"),
    ]);

    res.json({
      friends: me?.friends || [],
      incoming,
      outgoing,
    });
  } catch (err) {
    console.error("GET /friends/relationships error:", err);
    res.status(500).json({ message: "Failed to load relationships" });
  }
});

router.get("/suggestions", verifyToken, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select("friends location");
    const meFriendIds = (me?.friends || []).map((id) => id.toString());
    const excludedIds = new Set([req.user.id, ...meFriendIds]);

    const existingRequests = await FriendRequest.find({
      $or: [{ fromUser: req.user.id }, { toUser: req.user.id }],
      status: { $in: ["pending", "accepted"] },
    });
    existingRequests.forEach((reqDoc) => {
      excludedIds.add(reqDoc.fromUser.toString());
      excludedIds.add(reqDoc.toUser.toString());
    });

    const suggestions = await User.find({
      _id: { $nin: Array.from(excludedIds) },
    })
      .select("_id name email avatarUrl location friends")
      .limit(8)
      .lean();

    const meFriendSet = new Set(meFriendIds);
    const meCity = me?.location
      ? me.location.split(",")[0].trim().toLowerCase()
      : null;
    const enriched = suggestions.map((candidate) => {
      const candidateFriendIds =
        candidate.friends?.map((id) => id.toString()) || [];
      const mutualCount = candidateFriendIds.reduce(
        (count, friendId) => (meFriendSet.has(friendId) ? count + 1 : count),
        0
      );
      const sharedLocation =
        candidate.location &&
        meCity &&
        candidate.location.split(",")[0].trim().toLowerCase() === meCity;

      return {
        _id: candidate._id,
        name: candidate.name,
        email: candidate.email,
        avatarUrl: candidate.avatarUrl,
        location: candidate.location,
        mutualCount,
        sharedLocation,
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error("GET /friends/suggestions error:", err);
    res.status(500).json({ message: "Failed to load suggestions" });
  }
});

router.post("/request", verifyToken, async (req, res) => {
  try {
    const { toUserId } = req.body;
    if (!toUserId)
      return res.status(400).json({ message: "Recipient is required" });
    if (toUserId === req.user.id)
      return res.status(400).json({ message: "Cannot friend yourself" });

    const [me, target] = await Promise.all([
      User.findById(req.user.id).select("friends"),
      User.findById(toUserId).select("friends"),
    ]);
    if (!target) return res.status(404).json({ message: "User not found" });

    if (me.friends.some((id) => id.equals(toUserId))) {
      return res.status(400).json({ message: "Already friends" });
    }

    const existing = await FriendRequest.findOne({
      $or: [
        { fromUser: req.user.id, toUser: toUserId },
        { fromUser: toUserId, toUser: req.user.id },
      ],
      status: "pending",
    });
    if (existing) return res.status(400).json({ message: "Request pending" });

    const request = await FriendRequest.create({
      fromUser: req.user.id,
      toUser: toUserId,
    });
    res.json(request);
  } catch (err) {
    console.error("POST /friends/request error:", err);
    res.status(500).json({ message: "Failed to send request" });
  }
});

router.post("/request/:id/respond", verifyToken, async (req, res) => {
  try {
    const { action } = req.body;
    const request = await FriendRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.toUser.toString() !== req.user.id)
      return res.status(403).json({ message: "Not authorized" });
    if (request.status !== "pending")
      return res.status(400).json({ message: "Request already handled" });

    if (action === "accept") {
      request.status = "accepted";
      await request.save();

      await Promise.all([
        User.findByIdAndUpdate(request.toUser, {
          $addToSet: { friends: request.fromUser },
        }),
        User.findByIdAndUpdate(request.fromUser, {
          $addToSet: { friends: request.toUser },
        }),
      ]);
      res.json({ message: "Friend added", status: "accepted" });
    } else if (action === "decline") {
      request.status = "declined";
      await request.save();
      res.json({ message: "Request declined", status: "declined" });
    } else {
      res.status(400).json({ message: "Unknown action" });
    }
  } catch (err) {
    console.error("POST /friends/request/:id/respond error:", err);
    res.status(500).json({ message: "Failed to respond to request" });
  }
});

router.delete("/request/:id", verifyToken, async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.fromUser.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await request.deleteOne();
    res.json({ message: "Friend request cancelled" });
  } catch (err) {
    console.error("DELETE /friends/request/:id error:", err);
    res.status(500).json({ message: "Failed to cancel request" });
  }
});

export default router;
