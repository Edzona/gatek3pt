"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import type { Review } from "@/lib/types";
import ReviewCard from "@/components/reviews/ReviewCard";
import { PageLoader } from "@/components/ui/Spinner";

export default function FeedPage() {
  const { ready } = useRequireAuth();
  const [scope, setScope] = useState<"friends" | "all">("friends");

  const { data: reviews, isLoading } = useSWR<Review[]>(
    ready ? `/feed?scope=${scope}` : null,
    fetcher
  );

  if (!ready) return <PageLoader />;

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold gradient-text mb-6">Feed</h1>

        <div className="flex gap-2 mb-6">
          {(["friends", "all"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                scope === s
                  ? "bg-brand-500 text-white shadow-lg"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {s === "all" ? "Everyone" : "Friends"}
            </button>
          ))}
        </div>

        {isLoading ? (
          <PageLoader />
        ) : reviews && reviews.length ? (
          <div className="space-y-4">
            {reviews.map((r) => (
              <ReviewCard key={r._id} review={r} showStore />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 py-12 text-center">
            {scope === "friends"
              ? "No activity yet. Add friends to see their reviews here."
              : "No reviews yet."}
          </p>
        )}
      </div>
    </div>
  );
}
