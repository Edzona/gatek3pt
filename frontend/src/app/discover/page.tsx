"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, MapPin, Navigation } from "lucide-react";
import toast from "react-hot-toast";
import { fetcher } from "@/lib/api";
import { formatPriceRange } from "@/lib/utils";
import type { Store, Business } from "@/lib/types";
import StoreMap from "@/components/map/StoreMap";
import { useStoreCache } from "@/store/storeCache";
import Card from "@/components/ui/Card";
import RatingBadge from "@/components/ui/RatingBadge";
import Button from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";

const CATEGORIES = ["All", "Vintage", "Streetwear", "Luxury", "Sneakers", "Thrift", "Accessories"];

type SearchMode = "text" | "nearby";

export default function DiscoverPage() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [mode, setMode] = useState<SearchMode>("text");
  const [category, setCategory] = useState("All");
  const [trigger, setTrigger] = useState<{ type: "text"; q: string; lat?: number; lng?: number } | { type: "nearby"; lat: number; lng: number } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const cacheStores = useStoreCache((s) => s.cache);

  // Build SWR key only when triggered
  const swrKey = useMemo(() => {
    if (!trigger) return null;
    if (trigger.type === "text") {
      const q = trigger.q.trim() || "clothing store";
      const locationParams =
        trigger.lat != null && trigger.lng != null
          ? `&lat=${trigger.lat}&lng=${trigger.lng}`
          : "";
      return `/maps/search?q=${encodeURIComponent(q)}${locationParams}`;
    }
    return `/maps/nearby?lat=${trigger.lat}&lng=${trigger.lng}`;
  }, [trigger]);

  const { data, isLoading } = useSWR<Store[]>(swrKey, fetcher, {
    onSuccess: () => setIsSearching(false),
    onError: () => setIsSearching(false),
  });

  // Fetch all businesses with claimed stores to show "View Business" button on map popups
  const { data: businesses } = useSWR<Business[]>("/business/public", fetcher);

  useEffect(() => {
    if (data?.length) cacheStores(data);
  }, [data, cacheStores]);

  const stores = useMemo(() => {
    const list = data || [];
    if (category === "All") return list;
    return list.filter((s) =>
      (s.category || "").toLowerCase().includes(category.toLowerCase())
    );
  }, [data, category]);

  const hasInput = searchTerm.trim().length > 0;

  const doSearch = () => {
    if (hasInput) {
      // Text search, biased toward the user's current location when available
      setMode("text");
      setIsSearching(true);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setTrigger({
              type: "text",
              q: searchTerm,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
          },
          () => {
            // Location denied/unavailable — fall back to unbiased text search
            setTrigger({ type: "text", q: searchTerm });
          },
          { enableHighAccuracy: true, timeout: 5000 }
        );
      } else {
        setTrigger({ type: "text", q: searchTerm });
      }
    } else {
      // Nearby search (default when no input)
      setMode("nearby");
      if (!navigator.geolocation) {
        toast.error("Geolocation not supported in your browser");
        return;
      }
      setIsSearching(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setTrigger({
            type: "nearby",
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        (err) => {
          setIsSearching(false);
          toast.error("Could not get your location: " + err.message);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  const loading = isLoading || isSearching;

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-black tracking-[-0.05em] text-stone-950 mb-2 uppercase">Discover Stores</h1>
          <p className="text-stone-600">gatekeeptwin</p>
        </div>

        {/* Search controls */}
        <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="text"
                placeholder="Search stores by name or area…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && doSearch()}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              />
            </div>
            <Button 
              onClick={doSearch} 
              isLoading={loading}
              variant={hasInput ? "primary" : "secondary"}
              className={hasInput ? "" : "bg-brand-100 text-stone-950 hover:bg-brand-200 border-brand-300"}
            >
              {hasInput ? (
                <><Search className="w-4 h-4 mr-2" /> Search</>
              ) : (
                <><Navigation className="w-4 h-4 mr-2" /> Nearby</>
              )}
            </Button>
          </div>
          <p className="text-xs text-stone-500 mt-2">
            {hasInput 
              ? "Press Enter or click Search to find stores matching your query."
              : "Click Nearby to find stores around your current location, or type to search by name/area."}
          </p>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                category === cat
                  ? "bg-stone-950 text-surface-light shadow-soft"
                  : "bg-surface text-stone-700 border border-brand-200 hover:bg-brand-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <PageLoader />
        ) : (
          <>
            <StoreMap
              stores={stores}
              userLocation={userLocation ?? undefined}
              onStoreSelect={(s) => router.push(`/store/${s._id}`)}
              businesses={businesses}
            />

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {stores.map((store) => (
                <Card
                  key={store._id}
                  isInteractive
                  className="p-5"
                  onClick={() => router.push(`/store/${store._id}`)}
                >
                  <div className="flex justify-between items-start mb-3 gap-2">
                    <h3 className="font-black text-lg tracking-[-0.02em] text-stone-950">{store.name}</h3>
                    <RatingBadge rating={store.rating} />
                  </div>
                  <p className="text-sm text-stone-500 mb-3 flex items-start gap-1">
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                    {store.address}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {store.category && (
                      <span className="px-2 py-1 bg-brand-100 rounded-lg text-xs text-stone-700">
                        {store.category}
                      </span>
                    )}
                    <span className="px-2 py-1 bg-brand-100 rounded-lg text-xs text-stone-700">
                      {formatPriceRange(store.priceRange)}
                    </span>
                  </div>
                </Card>
              ))}
            </div>

            {!stores.length && !trigger && (
              <p className="text-center text-stone-500 py-12">
                Click the Nearby button to find stores near you, or type a store name to search.
              </p>
            )}

            {!stores.length && trigger && (
              <p className="text-center text-stone-500 py-12">
                No stores found. Try a different search or location.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

