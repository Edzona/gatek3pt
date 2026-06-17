"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { MapPin, Trophy, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { fetcher } from "@/lib/api";
import api, { apiError } from "@/lib/api";
import { formatPriceRange } from "@/lib/utils";
import { useStoreCache } from "@/store/storeCache";
import { useAuthStore } from "@/store/authStore";
import type { Review } from "@/lib/types";
import RatingBadge from "@/components/ui/RatingBadge";
import Button from "@/components/ui/Button";
import ReviewForm from "@/components/reviews/ReviewForm";
import ReviewCard from "@/components/reviews/ReviewCard";
import { PageLoader } from "@/components/ui/Spinner";

export default function StoreDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const storeId = params?.id as string;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const cached = useStoreCache((s) => s.stores[storeId]);

  const { data: reviews, isLoading, mutate } = useSWR<Review[]>(
    storeId ? `/reviews/${storeId}` : null,
    fetcher
  );

  const addToRankings = async () => {
    toast("Review the store to add it to your rankings.", { icon: "💡" });
  };

  // Derive a display name: prefer cache, else from a populated review store, else fallback.
  const reviewStore = reviews?.find((r) => typeof r.storeId !== "string")?.storeId;
  const store =
    cached ||
    (reviewStore && typeof reviewStore !== "string" ? reviewStore : undefined);

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="bg-white rounded-3xl shadow-soft p-6 mb-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold">{store?.name || "Store"}</h1>
              {store?.address && (
                <p className="text-gray-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> {store.address}
                </p>
              )}
            </div>
            <RatingBadge rating={store?.rating} />
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {store?.category && (
              <span className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                {store.category}
              </span>
            )}
            <span className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
              {formatPriceRange(store?.priceRange)}
            </span>
          </div>

          {isAuthenticated && (
            <Button
              variant="outline"
              className="mt-5 flex items-center gap-2"
              onClick={addToRankings}
            >
              <Trophy className="w-4 h-4" /> Add to my rankings
            </Button>
          )}
        </div>

        {isAuthenticated && (
          <div className="mb-6">
            <ReviewForm storeId={storeId} onSuccess={() => mutate()} />
          </div>
        )}

        <h2 className="text-xl font-bold mb-4">
          Reviews {reviews ? `(${reviews.length})` : ""}
        </h2>

        {isLoading ? (
          <PageLoader />
        ) : reviews && reviews.length ? (
          <div className="space-y-4">
            {reviews.map((r) => (
              <ReviewCard key={r._id} review={r} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 py-8 text-center">
            No reviews yet. Be the first to review!
          </p>
        )}
      </div>
    </div>
  );
}
