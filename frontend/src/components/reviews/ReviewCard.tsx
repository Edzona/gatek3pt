"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import api, { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Avatar from "@/components/ui/Avatar";
import RatingBadge from "@/components/ui/RatingBadge";
import type { Review, ReviewComment } from "@/lib/types";

function userOf(value: Review["userId"]) {
  if (typeof value === "string") return { _id: value, name: "User", avatarUrl: undefined };
  return value;
}

function storeOf(value: Review["storeId"]) {
  if (typeof value === "string") return undefined;
  return value;
}

export default function ReviewCard({
  review,
  showStore = false,
}: {
  review: Review;
  showStore?: boolean;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const author = userOf(review.userId);
  const store = storeOf(review.storeId);

  const [likes, setLikes] = useState<string[]>(review.likes || []);
  const [comments, setComments] = useState<ReviewComment[]>(review.comments || []);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");

  const liked = currentUser ? likes.includes(currentUser._id) : false;

  const toggleLike = async () => {
    try {
      const { data } = await api.post(`/reviews/${review._id}/like`);
      setLikes(data.likes || []);
    } catch (err) {
      toast.error(apiError(err, "Could not like"));
    }
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    try {
      const { data } = await api.post(`/reviews/${review._id}/comments`, { text });
      setComments((c) => [...c, data.comment]);
      setCommentText("");
    } catch (err) {
      toast.error(apiError(err, "Could not comment"));
    }
  };

  return (
    <article className="bg-white rounded-2xl shadow-soft p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/users/${author._id}`}>
            <Avatar name={author.name} src={author.avatarUrl} size="md" />
          </Link>
          <div>
            <Link href={`/users/${author._id}`} className="font-semibold hover:underline">
              {author.name}
            </Link>
            {review.createdAt && (
              <p className="text-xs text-gray-400">
                {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
              </p>
            )}
          </div>
        </div>
        <RatingBadge rating={review.rating} />
      </div>

      {showStore && store && (
        <Link
          href={`/store/${store._id}`}
          className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline"
        >
          {store.name}
        </Link>
      )}

      {review.comment && <p className="mt-3 text-gray-700">{review.comment}</p>}

      <div className="mt-2 flex flex-wrap gap-2">
        {review.category && (
          <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs text-gray-700">
            {review.category}
          </span>
        )}
        {review.favoriteItem && (
          <span className="px-2 py-1 bg-pink-50 text-accent-pink rounded-lg text-xs">
            ❤ {review.favoriteItem}
          </span>
        )}
        {review.priceRange && review.priceRange !== "Unknown" && (
          <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs text-gray-700">
            {review.priceRange}
          </span>
        )}
      </div>

      {!!review.images?.length && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {review.images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={img}
              alt="review"
              className="w-full h-24 object-cover rounded-xl"
            />
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-4 text-sm">
        <button
          onClick={toggleLike}
          className={`flex items-center gap-1.5 ${liked ? "text-red-500" : "text-gray-500 hover:text-red-500"}`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
          {likes.length}
        </button>
        <button
          onClick={() => setShowComments((s) => !s)}
          className="flex items-center gap-1.5 text-gray-500 hover:text-brand-600"
        >
          <MessageCircle className="w-4 h-4" />
          {comments.length}
        </button>
      </div>

      {showComments && (
        <div className="mt-3 space-y-3 border-t border-gray-100 pt-3">
          {comments.map((c, i) => {
            const cu = typeof c.user === "string" ? { name: "User", avatarUrl: undefined } : c.user;
            return (
              <div key={c._id || i} className="flex items-start gap-2">
                <Avatar name={cu.name} src={cu.avatarUrl} size="sm" />
                <div className="bg-gray-50 rounded-xl px-3 py-2 text-sm">
                  <span className="font-medium">{cu.name}</span>{" "}
                  <span className="text-gray-700">{c.text}</span>
                </div>
              </div>
            );
          })}
          <form onSubmit={addComment} className="flex items-center gap-2">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment…"
              className="flex-1 px-3 py-2 rounded-full border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button type="submit" className="text-brand-600 p-2 hover:bg-brand-50 rounded-full">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
