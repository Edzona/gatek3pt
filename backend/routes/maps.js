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

router.get("/nearby", async (req, res) => {
  const { lat, lng } = req.query;
  try {
    if (!lat || !lng) {
      return res.status(400).json({ error: "Missing lat/lng parameters" });
    }

    const apiUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=clothing_store&key=${process.env.GOOGLE_API_KEY}`;
    const { data } = await axios.get(apiUrl);

    if (data.status === "ZERO_RESULTS") {
      return res.json([]);
    }

    if (data.status !== "OK") {
      console.error("Google API error:", data);
      return res.status(500).json({ error: "Failed to fetch places" });
    }

    const stores = [];
    for (const place of data.results) {
      const payload = {
        name: place.name,
        address: place.vicinity,
        rating: place.rating || 0,
        category: place.types?.[0] || "Other",
        latitude: place.geometry?.location?.lat || 0,
        longitude: place.geometry?.location?.lng || 0,
        priceRange: mapPriceLevel(place.price_level),
      };

      const existing = await Store.findOneAndUpdate(
        { name: place.name },
        payload,
        { new: true }
      );

      if (existing) {
        stores.push(existing);
      } else {
        const newStore = await Store.create(payload);
        stores.push(newStore);
      }
    }

    res.json(stores);
  } catch (err) {
    console.error("❌ API Request failed:", err.message);
    res.status(500).json({ error: "Failed to fetch places" });
  }
});

router.get("/search", async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: "Missing q parameter" });

  try {
    const regex = new RegExp(q, "i");
    let stores = await Store.find({
      $or: [{ name: regex }, { address: regex }],
    });

    if (stores.length === 0) {
      const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        q
      )}&type=clothing_store&key=${process.env.GOOGLE_API_KEY}`;
      const { data } = await axios.get(searchUrl);

      if (data.status === "ZERO_RESULTS") {
        return res.json([]);
      }

      if (data.status !== "OK") {
        console.error("Google text search error:", data);
        return res.status(500).json({ error: "Failed to fetch stores" });
      }

      const docs = await Promise.all(
        data.results.map(async (place) => {
          const payload = {
            name: place.name,
            address: place.formatted_address || place.vicinity,
            rating: place.rating || 0,
            category: place.types?.[0] || "Other",
            latitude: place.geometry?.location?.lat || 0,
            longitude: place.geometry?.location?.lng || 0,
            priceRange: mapPriceLevel(place.price_level),
          };

          return Store.findOneAndUpdate({ name: place.name }, payload, {
            new: true,
            upsert: true,
          });
        })
      );

      stores = docs.filter(Boolean);
    }

    res.json(stores);
  } catch (err) {
    console.error("❌ Store search failed:", err.message);
    res.status(500).json({ error: "Failed to search stores" });
  }
});

export default router;
