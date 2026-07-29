"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, MapPin, Navigation, Heart, Bookmark } from "lucide-react";
import toast from "react-hot-toast";
import { fetcher, apiError } from "@/lib/api";
import { formatPriceRange, cn } from "@/lib/utils";
import type { Store, Business } from "@/lib/types";
import StoreMap from "@/components/map/StoreMap";
import { useStoreCache } from "@/store/storeCache";
import RatingBadge from "@/components/ui/RatingBadge";
import RetroButton from "@/components/ui/RetroButton";
import { PageLoader } from "@/components/ui/Spinner";
import RetroWindow from "@/components/ui/RetroWindow";
import { useAuthStore } from "@/store/authStore";
import FriendsPanel from "@/components/friends/FriendsPanel";

const CATEGORIES = ["All", "Vintage", "Streetwear", "Luxury", "Sneakers", "Thrift", "Accessories"];

type SearchMode = "text" | "nearby";

export default function DashboardPage() {
  const router = useRouter();
  const [friendsCollapsed, setFriendsCollapsed] = useState(false);
  const { isAuthenticated, user } = useAuthStore((s) => ({ isAuthenticated: s.isAuthenticated, user: s.user }));
  const isBusinessAccount = user?.userType === "business" || (Array.isArray(user?.businesses) && user.businesses.length > 0);
  const [searchTerm, setSearchTerm] = useState("");
  const [mode, setMode] = useState<SearchMode>("text");
  const [category, setCategory] = useState("All");
  const [trigger, setTrigger] = useState<
    | { type: "text"; q: string; lat?: number; lng?: number }
    | { type: "nearby"; lat: number; lng: number }
    | null
  >(null);
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loved, setLoved] = useState<Set<string>>(new Set());
  const [wantToGo, setWantToGo] = useState<Set<string>>(new Set());
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const cacheStores = useStoreCache((s) => s.cache);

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
    onError: (err) => {
      setIsSearching(false);
      toast.error(apiError(err, "Search failed"));
    },
  });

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
      setMode("text");
      setIsSearching(true);
      setTrigger({
        type: "text",
        q: searchTerm,
      });
    } else {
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

  const toggleLoved = (id: string) => {
    setLoved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast("Removed from loves");
      } else {
        next.add(id);
        toast.success("Loved");
      }
      return next;
    });
  };

  const toggleWantToGo = (id: string) => {
    setWantToGo((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast("Removed from want-to-go list");
      } else {
        next.add(id);
        toast.success("Saved to want-to-go list");
      }
      return next;
    });
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] bg-win-cream p-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4 h-full">
        <RetroWindow title="Map" className="h-full flex flex-col" contentClassName="p-0 overflow-hidden flex-1">
          <StoreMap
            stores={stores}
            userLocation={userLocation ?? undefined}
            selectedStore={selectedStore}
            onSelectedStoreChange={setSelectedStore}
            onStoreSelect={(s) => router.push(`/store/${s._id}`)}
            businesses={businesses}
            className="h-full rounded-none"
          />
        </RetroWindow>

        <div className="flex flex-col gap-4 h-full overflow-hidden">
          <RetroWindow title="Search & Results" className="flex-1 flex flex-col min-h-0" contentClassName="flex-1 overflow-hidden p-3">
          <div className="flex flex-col h-full gap-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-win-dark" />
                <input
                  type="text"
                  placeholder="Search stores…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && doSearch()}
                  className="win95-input pl-7"
                />
              </div>
              <RetroButton onClick={doSearch} isLoading={loading} className="whitespace-nowrap">
                {hasInput ? (
                  <><Search className="w-4 h-4" /> Search</>
                ) : (
                  <><Navigation className="w-4 h-4" /> Nearby</>
                )}
              </RetroButton>
            </div>

            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={cn("win95-tab", category === cat && "win95-tab-active")}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {loading ? (
                <PageLoader />
              ) : stores.length ? (
                stores.map((store) => (
                  <div
                    key={store._id}
                    onClick={() => setSelectedStore(store)}
                    className="bg-white text-black p-3 border border-win-dark cursor-pointer hover:bg-gray-100"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-sm">{store.name}</h3>
                      <RatingBadge rating={store.rating} />
                    </div>
                    <p className="text-xs text-gray-600 mb-2 flex items-start gap-1">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                      {store.address}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {store.category && (
                          <span className="px-2 py-0.5 bg-win-gray text-xs border border-win-dark">{store.category}</span>
                        )}
                        <span className="px-2 py-0.5 bg-win-gray text-xs border border-win-dark">{formatPriceRange(store.priceRange)}</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleLoved(store._id); }}
                          className={cn("win95-icon-btn", loved.has(store._id) && "text-red-700")}
                          aria-label="Love"
                        >
                          <Heart className="w-3 h-3" fill={loved.has(store._id) ? "currentColor" : "none"} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleWantToGo(store._id); }}
                          className={cn("win95-icon-btn", wantToGo.has(store._id) && "text-blue-700")}
                          aria-label="Want to go"
                        >
                          <Bookmark className="w-3 h-3" fill={wantToGo.has(store._id) ? "currentColor" : "none"} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : !trigger ? (
                <p className="text-center text-win-darker text-sm py-8">
                  Click Nearby to find stores around you, or type a name to search.
                </p>
              ) : (
                <p className="text-center text-win-darker text-sm py-8">
                  No stores found. Try a different search or location.
                </p>
              )}
            </div>
          </div>
          </RetroWindow>
          {isAuthenticated && !isBusinessAccount && (
            <RetroWindow
              title="Friends"
              className="shrink-0"
              contentClassName="max-h-64 overflow-y-auto p-0"
              onMinimize={() => setFriendsCollapsed((c) => !c)}
            >
              {!friendsCollapsed && <FriendsPanel />}
            </RetroWindow>
          )}
        </div>
      </div>
    </div>
  );
}
