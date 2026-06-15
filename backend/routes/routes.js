import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import Store from "../models/Store.js"; // ✅ import your model
dotenv.config();

const router = express.Router();

router.get("/nearby", async (req, res) => {
  const { lat, lng } = req.query;
  const apiKey = process.env.GOOGLE_API_KEY;
  const priceMap = ["Free", "$", "$$", "$$$", "$$$$"];

  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=clothing_store&key=${apiKey}`;
    const response = await axios.get(url);

    const results = response.data.results.map((place) => ({
      name: place.name,
      address: place.vicinity,
      rating: place.rating,
      category: place.types?.[0] || "Other",
      priceRange:
        priceMap[place.price_level] ??
        (typeof place.price_level === "number" ? "$".repeat(place.price_level) : "Unknown"),
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
    }));

    // ✅ Save or update each store in MongoDB
    const names = [];
    for (const s of results) {
      const doc = await Store.findOneAndUpdate(
        { name: s.name }, // find by name (could also use place_id)
        {
          name: s.name,
          address: s.address,
          rating: s.rating,
          category: s.category,
          latitude: s.lat,
          longitude: s.lng,
          priceRange: s.priceRange || "Unknown",
        },
        { upsert: true, new: true }
      );
      if (doc) names.push(doc.name);
    }

    const storedStores = await Store.find({ name: { $in: names } });

    res.json(storedStores);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch places" });
  }
});

export default router;
