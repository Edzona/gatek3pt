// ============================================
// FILE 2: backend/routes/rankings.js
// UPDATED VERSION (added userId field)
// ============================================

import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Review from "../models/Review.js";
import Store from "../models/Store.js";
import UserStoreRanking from "../models/UserStoreRanking.js";
import Comparison from "../models/Comparison.js";
import verifyToken from "../middleware/verifyToken.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();
const DEFAULT_SCORE = 1200;
const DEFAULT_QUEUE_LIMIT = 3;

// --------------------------
// Helper utilities
// --------------------------

const parseTagsParam = (value) =>
  (value || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

const normalizeTagsInput = (value) => {
  if (Array.isArray(value)) {
    return value.map((tag) => `${tag}`.trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return parseTagsParam(value);
  }
  return [];
};

const formatStoreSummary = (storeDoc, overrides = {}) => {
  if (!storeDoc) return null;
  const store =
    typeof storeDoc.toObject === "function" ? storeDoc.toObject() : storeDoc;

  const resolvedCategory =
    Object.prototype.hasOwnProperty.call(overrides, "category") &&
    overrides.category !== undefined
      ? overrides.category
      : store.category;
  const resolvedPriceRange =
    Object.prototype.hasOwnProperty.call(overrides, "priceRange") &&
    overrides.priceRange !== undefined
      ? overrides.priceRange
      : store.priceRange;

  return {
    id: store._id?.toString(),
    name: store.name,
    address: store.address,
    category: resolvedCategory,
    priceRange: resolvedPriceRange,
    rating: store.rating,
    imageUrl: store.imageUrl || store.coverUrl || null,
    tags: store.tags || [],
  };
};
const formatRankingPayload = async (rankings, metaFetcher) =>
  Promise.all(
    rankings.map(async (entry, idx) => {
      const meta = metaFetcher
        ? await metaFetcher(entry.storeId)
        : { resolvedPrice: entry.storeId?.priceRange, resolvedCategory: entry.storeId?.category };
      return {
        rank: idx + 1,
        score: entry.score,
        lastDelta: entry.lastDelta,
        comparisonsCount: entry.comparisonsCount,
        lastComparedAt: entry.lastComparedAt,
        store: formatStoreSummary(entry.storeId, {
          priceRange: meta?.resolvedPrice,
          category: meta?.resolvedCategory,
        }),
      };
    })
  );

const expectedScore = (scoreA, scoreB) =>
  1 / (1 + Math.pow(10, (scoreB - scoreA) / 400));

const getKFactor = (entry, weight) => {
  const base = entry.comparisonsCount < 10 ? 40 : 20;
  return base * weight;
};

const describeReason = (context, store) => {
  if (!context) return "Top ranked fallback";
  const reasons = [];
  if (context.category && context.category === store.category) {
    reasons.push(`Matches ${context.category}`);
  }
  if (context.priceLevel && context.priceLevel === store.priceRange) {
    reasons.push(`Same price level (${context.priceLevel})`);
  }
  if (context.tags?.length && store.tags?.length) {
    const overlap = store.tags.filter((tag) => context.tags.includes(tag));
    if (overlap.length) {
      reasons.push(`Shares tags: ${overlap.join(", ")}`);
    }
  }
  return reasons.length ? reasons.join(" · ") : "Top ranked fallback";
};

const overlapScore = (context, store) => {
  if (!context) return 0;
  let score = 0;
  if (context.category && context.category === store.category) score += 2;
  if (context.priceLevel && context.priceLevel === store.priceRange) score += 1;
  if (context.tags?.length && store.tags?.length) {
    const overlap = store.tags.filter((tag) => context.tags.includes(tag));
    score += overlap.length;
  }
  return score;
};

const determineInitialScore = async (userId) => {
  const existing = await UserStoreRanking.find({ userId })
    .sort({ score: 1 })
    .select("score")
    .lean();

  if (!existing.length) return DEFAULT_SCORE;
  const mid = Math.floor(existing.length / 2);
  if (existing.length % 2 === 0) {
    return Math.round((existing[mid - 1].score + existing[mid].score) / 2);
  }
  return existing[mid].score;
};

const findOrCreateRanking = async (userId, storeId) => {
  let ranking = await UserStoreRanking.findOne({ userId, storeId });
  if (ranking) return ranking;

  const initialScore = await determineInitialScore(userId);
  ranking = new UserStoreRanking({
    userId,
    storeId,
    score: initialScore,
    lastDelta: 0,
    comparisonsCount: 0,
  });

  return ranking.save();
};

const parseObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return new mongoose.Types.ObjectId(id);
};

const PRICE_LEVELS = ["$", "$$", "$$$", "$$$$"];
const PRICE_LEVEL_TO_INDEX = PRICE_LEVELS.reduce((acc, level, idx) => {
  acc[level] = idx;
  return acc;
}, {});

const normalizePriceToken = (value) => {
  if (!value) return null;
  const token = String(value).trim();
  return Object.prototype.hasOwnProperty.call(PRICE_LEVEL_TO_INDEX, token)
    ? token
    : null;
};

const computeAveragePriceToken = (tokens = []) => {
  if (!tokens.length) return null;
  const sum = tokens.reduce((acc, token) => acc + PRICE_LEVEL_TO_INDEX[token], 0);
  const avgIndex = Math.round(sum / tokens.length);
  const clamped = Math.min(Math.max(avgIndex, 0), PRICE_LEVELS.length - 1);
  return PRICE_LEVELS[clamped];
};

const fetchUserPriceRange = async (storeId) => {
  const objectId = parseObjectId(storeId);
  if (!objectId) return null;
  const reviews = await Review.find({
    storeId: objectId,
    priceRange: { $in: PRICE_LEVELS },
  })
    .select("priceRange")
    .lean();
  const tokens = reviews
    .map((doc) => normalizePriceToken(doc.priceRange))
    .filter(Boolean);
  if (!tokens.length) return null;
  return computeAveragePriceToken(tokens);
};

const fetchUserCategory = async (storeId) => {
  const objectId = parseObjectId(storeId);
  if (!objectId) return null;
  const reviews = await Review.find({
    storeId: objectId,
    category: { $exists: true, $ne: null },
  })
    .select("category")
    .lean();
  if (!reviews.length) return null;
  const counts = reviews.reduce((acc, review) => {
    const category = `${review.category || ""}`.trim();
    if (!category) return acc;
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {});
  let winner = null;
  let max = 0;
  Object.entries(counts).forEach(([category, count]) => {
    if (count > max) {
      winner = category;
      max = count;
    }
  });
  return winner;
};

const createStoreMetaFetcher = () => {
  const cache = new Map();
  return async (storeDoc) => {
    if (!storeDoc) {
      return {
        userPrice: null,
        userCategory: null,
        resolvedPrice: null,
        resolvedCategory: null,
      };
    }
    const id = storeDoc._id?.toString();
    if (!id) {
      return {
        userPrice: null,
        userCategory: null,
        resolvedPrice: storeDoc.priceRange || null,
        resolvedCategory: storeDoc.category || null,
      };
    }
    if (cache.has(id)) {
      return cache.get(id);
    }
    const [userPrice, userCategory] = await Promise.all([
      fetchUserPriceRange(id),
      fetchUserCategory(id),
    ]);
    const meta = {
      userPrice,
      userCategory,
      resolvedPrice: userPrice || storeDoc.priceRange || null,
      resolvedCategory: userCategory || storeDoc.category || null,
    };
    cache.set(id, meta);
    return meta;
  };
};

// --------------------------
// Leaderboard (existing functionality)
// --------------------------

router.get("/", async (req, res) => {
  try {
    const rankings = await Review.aggregate([
      {
        $group: {
          _id: "$userId",
          totalReviews: { $sum: 1 },
          avgRating: { $avg: "$rating" },
        },
      },
      { $sort: { totalReviews: -1, avgRating: -1 } },
      { $limit: 10 },
    ]);

    const detailed = await Promise.all(
      rankings.map(async (r) => {
        const user = await User.findById(r._id).lean();
        return {
          userId: r._id,
          name: user?.name || user?.email?.split("@")[0] || "Anonymous",
          email: user?.email || "N/A",
          totalReviews: r.totalReviews,
          avgRating: r.avgRating ? r.avgRating.toFixed(2) : "0.00",
        };
      })
    );

    res.json(detailed);
  } catch (err) {
    console.error("Error fetching leaderboard:", err);
    res.status(500).json({ message: "Error fetching rankings" });
  }
});

// --------------------------
// Personalized ranking APIs
// --------------------------

router.get("/list", verifyToken, async (req, res) => {
  try {
    const rankings = await UserStoreRanking.find({ userId: req.user.id })
      .populate("storeId")
      .sort({ score: -1 });

    const validRankings = rankings.filter((r) => r.storeId);
    const fetchStoreMeta = createStoreMetaFetcher();
    const payload = await formatRankingPayload(validRankings, fetchStoreMeta);
    res.json({ rankings: payload });
  } catch (err) {
    console.error("Error loading ranking list:", err);
    res.status(500).json({ message: "Failed to load rankings" });
  }
});

router.get("/queue", verifyToken, async (req, res) => {
  const { storeId, limit, category, priceLevel, tags } = req.query;
  const queueLimit = Math.min(Number(limit) || DEFAULT_QUEUE_LIMIT, 5);
  const tagList = parseTagsParam(tags);
  const fetchStoreMeta = createStoreMetaFetcher();

  try {
    let subjectStore = null;
    if (storeId && storeId !== "new") {
      const parsed = parseObjectId(storeId);
      if (!parsed) {
        return res.status(400).json({ message: "Invalid storeId" });
      }
      subjectStore = await Store.findById(parsed).lean();
      if (!subjectStore) {
        return res.status(404).json({ message: "Store not found" });
      }
    }

    const subjectPriceMeta = subjectStore
      ? await fetchStoreMeta(subjectStore)
      : { userPrice: null, resolvedPrice: null, resolvedCategory: null };

    const context = {
      category:
        category ||
        subjectPriceMeta.resolvedCategory ||
        subjectStore?.category ||
        null,
      priceLevel:
        priceLevel ||
        subjectPriceMeta.userPrice ||
        subjectPriceMeta.resolvedPrice ||
        null,
      tags: tagList.length ? tagList : subjectStore?.tags || [],
    };

    const rankings = await UserStoreRanking.find({ userId: req.user.id })
      .populate("storeId")
      .sort({ score: -1 })
      .lean();

    const overlaps = [];
    const fallbacks = [];
    const ignoredIds = new Set();
    if (storeId && storeId !== "new") ignoredIds.add(storeId);

    for (const entry of rankings) {
      const store = entry.storeId;
      if (!store) continue;
      const id = store._id?.toString();
      if (ignoredIds.has(id)) continue;

      const priceMeta = await fetchStoreMeta(store);
      const storeSummary = formatStoreSummary(store, {
        priceRange: priceMeta.resolvedPrice,
        category: priceMeta.resolvedCategory,
      });

      const candidate = {
        store: storeSummary,
        ranking: {
          score: entry.score,
          comparisonsCount: entry.comparisonsCount,
          lastComparedAt: entry.lastComparedAt,
        },
      };

      const overlap = overlapScore(context, storeSummary);
      candidate.reason =
        overlap > 0 ? describeReason(context, storeSummary) : "Top ranked fallback";
      candidate.overlap = overlap;

      if (overlap > 0) overlaps.push(candidate);
      else fallbacks.push(candidate);

      ignoredIds.add(id);
    }

    overlaps.sort((a, b) => b.overlap - a.overlap);
    fallbacks.sort((a, b) => (b.ranking?.score || 0) - (a.ranking?.score || 0));

    const selected = [];
    const pullFrom = (source) => {
      while (selected.length < queueLimit && source.length) {
        selected.push(source.shift());
      }
    };

    pullFrom(overlaps);
    pullFrom(fallbacks);

    res.json({
      subject: subjectStore
        ? formatStoreSummary(subjectStore, {
            priceRange: subjectPriceMeta.resolvedPrice,
            category: subjectPriceMeta.resolvedCategory,
          })
        : null,
      context,
      candidates: selected,
    });
  } catch (err) {
    console.error("Error building comparison queue:", err);
    res.status(500).json({ message: "Failed to load queue" });
  }
});

router.post("/comparisons", verifyToken, async (req, res) => {
  const { winnerStoreId, loserStoreId, weight = 1, context = {} } = req.body;

  if (!winnerStoreId || !loserStoreId) {
    return res.status(400).json({ message: "winnerStoreId and loserStoreId required" });
  }

  if (winnerStoreId === loserStoreId) {
    return res.status(400).json({ message: "Stores must be different" });
  }

  const winnerObjectId = parseObjectId(winnerStoreId);
  const loserObjectId = parseObjectId(loserStoreId);

  if (!winnerObjectId || !loserObjectId) {
    return res.status(400).json({ message: "Invalid store identifiers" });
  }

  try {
    const [winnerRanking, loserRanking] = await Promise.all([
      findOrCreateRanking(req.user.id, winnerObjectId),
      findOrCreateRanking(req.user.id, loserObjectId),
    ]);

    const sanitizedContext = {
      category: context.category || null,
      priceLevel: context.priceLevel || null,
      tags: normalizeTagsInput(context.tags),
    };

    const winnerExpected = expectedScore(winnerRanking.score, loserRanking.score);
    const loserExpected = expectedScore(loserRanking.score, winnerRanking.score);
    const weightValue = Number.isFinite(weight) && weight > 0 ? weight : 1;

    const winnerK = getKFactor(winnerRanking, weightValue);
    const loserK = getKFactor(loserRanking, weightValue);

    const winnerDelta = winnerK * (1 - winnerExpected);
    const loserDelta = loserK * (0 - loserExpected);

    winnerRanking.score = Math.round(winnerRanking.score + winnerDelta);
    loserRanking.score = Math.round(loserRanking.score + loserDelta);
    winnerRanking.lastDelta = Math.round(winnerDelta);
    loserRanking.lastDelta = Math.round(loserDelta);
    winnerRanking.comparisonsCount += 1;
    loserRanking.comparisonsCount += 1;
    winnerRanking.lastComparedAt = new Date();
    loserRanking.lastComparedAt = new Date();

    await Promise.all([winnerRanking.save(), loserRanking.save()]);

    await Comparison.create({
      userId: req.user.id,
      winnerStoreId: winnerObjectId,
      loserStoreId: loserObjectId,
      weight: weightValue,
      context: {
        category: sanitizedContext.category,
        priceLevel: sanitizedContext.priceLevel,
        tags: sanitizedContext.tags,
        timestamp: new Date(),
      },
    });

    const rankings = await UserStoreRanking.find({ userId: req.user.id })
      .populate("storeId")
      .sort({ score: -1 });
    const validRankings = rankings.filter((r) => r.storeId);
    const fetchStoreMeta = createStoreMetaFetcher();
    const payload = await formatRankingPayload(validRankings, fetchStoreMeta);

    res.json({
      rankings: payload,
      updated: {
        winner: {
          id: winnerRanking.storeId?.toString(),
          score: winnerRanking.score,
          lastDelta: winnerRanking.lastDelta,
        },
        loser: {
          id: loserRanking.storeId?.toString(),
          score: loserRanking.score,
          lastDelta: loserRanking.lastDelta,
        },
      },
      message: "Ranking updated",
    });
  } catch (err) {
    console.error("Error updating rankings:", err);
    res.status(500).json({ message: "Failed to log comparison" });
  }
});

router.post("/reset", verifyToken, async (req, res) => {
  try {
    const [rankingsResult, comparisonsResult] = await Promise.all([
      UserStoreRanking.deleteMany({ userId: req.user.id }),
      Comparison.deleteMany({ userId: req.user.id }),
    ]);

    res.json({
      message: "Rankings reset",
      removedRankings: rankingsResult.deletedCount,
      removedComparisons: comparisonsResult.deletedCount,
    });
  } catch (err) {
    console.error("Error resetting rankings:", err);
    res.status(500).json({ message: "Failed to reset rankings" });
  }
});

router.post("/reorder", verifyToken, async (req, res) => {
  const { orderedStoreIds } = req.body;
  if (!Array.isArray(orderedStoreIds) || !orderedStoreIds.length) {
    return res.status(400).json({ message: "orderedStoreIds array is required." });
  }

  try {
    const rankings = await UserStoreRanking.find({ userId: req.user.id }).sort({ score: -1 });
    if (!rankings.length) {
      return res.status(400).json({ message: "No rankings available to reorder." });
    }

    if (orderedStoreIds.length !== rankings.length) {
      return res.status(400).json({ message: "orderedStoreIds must include every ranked store." });
    }

    const uniqueIds = new Set(orderedStoreIds);
    if (uniqueIds.size !== orderedStoreIds.length) {
      return res.status(400).json({ message: "Duplicate store identifiers detected." });
    }

    const currentScores = rankings.map((entry) => entry.score);
    const rankingMap = new Map(rankings.map((entry) => [entry.storeId?.toString(), entry]));

    const saveOperations = orderedStoreIds.map((storeId, index) => {
      const rankingDoc = rankingMap.get(storeId);
      if (!rankingDoc) {
        throw new Error("Invalid store identifier in orderedStoreIds.");
      }
      const newScore = currentScores[index] ?? currentScores[currentScores.length - 1];
      rankingDoc.score = newScore;
      rankingDoc.lastComparedAt = new Date();
      return rankingDoc.save();
    });

    await Promise.all(saveOperations);

    const fetchStoreMeta = createStoreMetaFetcher();
    const updatedRankings = await UserStoreRanking.find({ userId: req.user.id })
      .populate("storeId")
      .sort({ score: -1 });
    const validRankings = updatedRankings.filter((r) => r.storeId);
    const payload = await formatRankingPayload(validRankings, fetchStoreMeta);

    res.json({
      rankings: payload,
      message: "Ranking order updated",
    });
  } catch (err) {
    console.error("Error reordering rankings:", err);
    res.status(500).json({ message: err.message || "Failed to reorder rankings" });
  }
});

router.delete(
  "/user/:userId",
  verifyToken,
  requireAdmin,
  async (req, res) => {
    const { userId } = req.params;
    const targetId = parseObjectId(userId);
    if (!targetId) {
      return res.status(400).json({ message: "Invalid user identifier" });
    }

    try {
      const [rankingsResult, comparisonsResult] = await Promise.all([
        UserStoreRanking.deleteMany({ userId: targetId }),
        Comparison.deleteMany({ userId: targetId }),
      ]);

      res.json({
        message: "User rankings cleared",
        removedRankings: rankingsResult.deletedCount,
        removedComparisons: comparisonsResult.deletedCount,
      });
    } catch (err) {
      console.error("Error clearing user rankings:", err);
      res.status(500).json({ message: "Failed to clear rankings" });
    }
  }
);

export default router;
