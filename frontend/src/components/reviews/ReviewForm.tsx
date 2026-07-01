"use client";

import { useState } from "react";
import { Star, ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";
import api, { apiError } from "@/lib/api";
import Button from "@/components/ui/Button";

const PRICE_OPTIONS = ["$", "$$", "$$$", "$$$$"];

const CATEGORY_OPTIONS = [
  "Vintage",
  "Streetwear",
  "Luxury",
  "Sneakers",
  "Thrift",
  "Archive",
  "Outdoor",
  "Accessories",
  "Other",
];

interface ReviewFormProps {
  storeId: string;
  onSuccess?: () => void;
}

export default function ReviewForm({ storeId, onSuccess }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState("");
  const [favoriteItem, setFavoriteItem] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).slice(0, 5);
    setFiles(selected);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      toast.error("Please pick a rating");
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append("storeId", storeId);
      form.append("rating", String(rating));
      if (comment) form.append("comment", comment);
      if (category) form.append("category", category);
      if (favoriteItem) form.append("favoriteItem", favoriteItem);
      if (priceRange) form.append("priceRange", priceRange);
      files.forEach((f) => form.append("images", f));

      await api.post("/reviews", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Review posted!");
      setRating(0);
      setComment("");
      setCategory("");
      setFavoriteItem("");
      setPriceRange("");
      setFiles([]);
      onSuccess?.();
    } catch (err) {
      toast.error(apiError(err, "Could not save review"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl shadow-soft p-6 space-y-4">
      <h3 className="font-bold text-lg">Write a review</h3>

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${n} star`}
          >
            <Star
              className={`w-7 h-7 transition-colors ${
                (hover || rating) >= n
                  ? "fill-amber-400 text-amber-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share your experience…"
        rows={3}
        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
        >
          <option value="">Select category</option>
          {CATEGORY_OPTIONS.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <input
          value={favoriteItem}
          onChange={(e) => setFavoriteItem(e.target.value)}
          placeholder="Favorite item"
          className="px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">Price:</span>
        {PRICE_OPTIONS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPriceRange(priceRange === p ? "" : p)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${
              priceRange === p
                ? "bg-brand-500 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 text-gray-700 cursor-pointer hover:bg-gray-200 text-sm font-medium">
          <ImagePlus className="w-4 h-4" />
          Add photos
          <input type="file" accept="image/*" multiple onChange={onFiles} className="hidden" />
        </label>
        {files.length > 0 && (
          <div className="flex gap-2 mt-3 flex-wrap">
            {files.map((f, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-3 py-1 bg-brand-50 text-brand-700 rounded-full text-xs"
              >
                {f.name.slice(0, 18)}
                <button
                  type="button"
                  onClick={() => setFiles(files.filter((_, idx) => idx !== i))}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <Button type="submit" isLoading={loading} className="w-full">
        Post review
      </Button>
    </form>
  );
}
