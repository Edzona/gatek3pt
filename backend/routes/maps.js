import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import Store from "../models/Store.js";

dotenv.config();
const router = express.Router();

const PRICE_MAP = ["Free", "¥", "¥¥", "¥¥¥", "¥¥¥¥"];
const mapPriceLevel = (level) => {
  if (typeof level !== "number") return "Unknown";
  if (level <= 0) return "Free";
  const index = Math.min(level, PRICE_MAP.length - 1);
  return PRICE_MAP[index] || "¥".repeat(Math.min(level, 4));
};

const isClothingStore = (types) =>
  Array.isArray(types) && types.includes("clothing_store");

const buildPayload = (place) => ({
  name: place.name,
  address: place.formatted_address || place.vicinity,
  rating: place.rating || 0,
  category: place.types?.[0] || "Other",
  latitude: place.geometry?.location?.lat || 0,
  longitude: place.geometry?.location?.lng || 0,
  priceRange: mapPriceLevel(place.price_level),
  googleTypes: place.types || [],
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Google Places caps each page at 20 results. Follow next_page_token to
// gather up to 3 pages (60 results total). Token needs a short delay
// before it becomes valid — retry a few times if Google hasn't activated
// it yet (INVALID_REQUEST), otherwise pagination silently truncates and
// result counts become inconsistent across identical requests.
async function fetchWithTokenRetry(url) {
  const maxAttempts = 6;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { data } = await axios.get(url);
    if (data.status !== "INVALID_REQUEST") return data;
    await sleep(1500);
  }
  return { status: "INVALID_REQUEST", results: [] };
}

async function fetchAllPages(initialUrl) {
  let results = [];
  let url = initialUrl;
  let status = "OK";
  let isFirstPage = true;

  for (let page = 0; page < 3; page++) {
    const data = isFirstPage
      ? (await axios.get(url)).data
      : await fetchWithTokenRetry(url);
    isFirstPage = false;
    status = data.status;

    console.log(
      `fetchAllPages page ${page}: status=${status}, results=${data.results?.length || 0}, hasNextToken=${!!data.next_page_token}`
    );

    if (status === "ZERO_RESULTS") break;
    if (status !== "OK") {
      console.warn(`fetchAllPages stopped at page ${page} due to status=${status}`);
      break;
    }

    results = results.concat(data.results || []);

    if (!data.next_page_token) {
      console.log(`fetchAllPages stopped at page ${page}: no next_page_token (no more pages)`);
      break;
    }

    await sleep(2000);
    const baseUrl = initialUrl.split("?")[0];
    url = `${baseUrl}?pagetoken=${data.next_page_token}&key=${process.env.GOOGLE_API_KEY}`;
  }

  // Only treat as fatal error if the very first page failed. Truncated
  // subsequent pages still return whatever was successfully gathered.
  return { results, status: results.length ? "OK" : status };
}

router.get("/nearby", async (req, res) => {
  const { lat, lng, radius } = req.query;
  try {
    if (!lat || !lng) {
      return res.status(400).json({ error: "Missing lat/lng parameters" });
    }

    const r = Math.min(Number(radius) || 2000, 5000);
    const apiUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${r}&type=clothing_store&key=${process.env.GOOGLE_API_KEY}`;
    const { results, status } = await fetchAllPages(apiUrl);

    if (status === "ZERO_RESULTS") {
      return res.json([]);
    }

    if (status !== "OK") {
      console.error("Google API error:", status);
      return res.status(500).json({ error: "Failed to fetch places" });
    }

    const filtered = results.filter((p) => isClothingStore(p.types));
    console.log(`Nearby: ${results.length} raw, ${filtered.length} after clothing_store filter`);

    const docs = await Promise.all(
      filtered.map((place) =>
        Store.findOneAndUpdate({ name: place.name }, buildPayload(place), {
          new: true,
          upsert: true,
        })
      )
    );
    const stores = docs.filter(Boolean);

    res.json(stores);
  } catch (err) {
    console.error("❌ API Request failed:", err.message);
    res.status(500).json({ error: "Failed to fetch places" });
  }
});

router.get("/search", async (req, res) => {
  const { q, lat, lng } = req.query;
  if (!q) return res.status(400).json({ error: "Missing q parameter" });

  try {
    const regex = new RegExp(q, "i");
    let stores = await Store.find({
      $and: [
        { $or: [{ name: regex }, { address: regex }] },
        { $or: [{ googleTypes: { $exists: false } }, { googleTypes: { $size: 0 } }, { googleTypes: "clothing_store" }] },
      ],
    });

    if (stores.length === 0) {
      const query = typeof q === "string" ? q.trim() : "";
      const normalized = query.toLowerCase();
      const isGeneric = !normalized || normalized === "clothing store";
      const locationBias = isGeneric && lat && lng ? `&location=${lat},${lng}&radius=5000` : "";
      const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        query
      )}&type=clothing_store${locationBias}&key=${process.env.GOOGLE_API_KEY}`;
      const { results, status } = await fetchAllPages(searchUrl);

      if (status === "ZERO_RESULTS") {
        return res.json([]);
      }

      if (status !== "OK") {
        console.error("Google text search error:", status);
        return res.status(500).json({ error: "Failed to fetch stores" });
      }

      const filteredResults = results.filter((p) => isClothingStore(p.types));
      console.log(`Search: ${results.length} raw, ${filteredResults.length} after clothing_store filter`);

      const docs = await Promise.all(
        filteredResults.map((place) =>
          Store.findOneAndUpdate({ name: place.name }, buildPayload(place), {
            new: true,
            upsert: true,
          })
        )
      );

      stores = docs.filter(Boolean);
    }

    res.json(stores);
  } catch (err) {
    console.error("❌ Store search failed:", err.message);
    res.status(500).json({ error: "Failed to search stores" });
  }
});

// Cleanup endpoint — remove non-clothing stores from DB
router.delete("/cleanup", async (req, res) => {
  try {
    const result = await Store.deleteMany({
      $and: [
        { googleTypes: { $exists: true } },
        { googleTypes: { $not: { $size: 0 } } },
        { googleTypes: { $ne: "clothing_store" } },
      ],
    });
    res.json({ deleted: result.deletedCount });
  } catch (err) {
    console.error("❌ Cleanup failed:", err.message);
    res.status(500).json({ error: "Cleanup failed" });
  }
});

// Validate endpoint — inspect raw vs filtered results without saving
router.get("/validate", async (req, res) => {
  const { lat, lng, q } = req.query;
  try {
    let rawUrl;
    if (lat && lng) {
      rawUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=clothing_store&key=${process.env.GOOGLE_API_KEY}`;
    } else if (q) {
      rawUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(q)}&type=clothing_store&key=${process.env.GOOGLE_API_KEY}`;
    } else {
      return res.status(400).json({ error: "Provide lat+lng or q" });
    }

    const { data } = await axios.get(rawUrl);
    const raw = data.results || [];
    const accepted = raw.filter((p) => isClothingStore(p.types));
    const rejected = raw.filter((p) => !isClothingStore(p.types));

    res.json({
      apiStatus: data.status,
      totalRaw: raw.length,
      acceptedCount: accepted.length,
      rejectedCount: rejected.length,
      accepted: accepted.map((p) => ({ name: p.name, types: p.types })),
      rejected: rejected.map((p) => ({ name: p.name, types: p.types })),
    });
  } catch (err) {
    console.error("❌ Validation failed:", err.message);
    res.status(500).json({ error: "Validation failed" });
  }
});

export default router;
