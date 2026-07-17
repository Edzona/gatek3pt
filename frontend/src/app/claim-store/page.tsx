"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Search, Navigation } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { Store, Business } from "@/lib/types";
import StoreMap from "@/components/map/StoreMap";
import Button from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";

type SearchMode = "text" | "nearby";

export default function ClaimStorePage() {
  const router = useRouter();
  const { user, isAuthenticated, setUser } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [trigger, setTrigger] = useState<{ type: SearchMode; q?: string; lat?: number; lng?: number } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [claimingStoreId, setClaimingStoreId] = useState<string | null>(null);

  const business = useMemo(() => {
    const businesses = user?.businesses;
    if (!businesses || !businesses.length) return null;
    const first = businesses[0];
    return typeof first === "string" ? null : (first as Business);
  }, [user]);

  useEffect(() => {
    if (isAuthenticated && business?.store) {
      // Already linked to a store — nothing to claim.
      router.push("/business/dashboard");
    }
  }, [isAuthenticated, business, router]);

  const swrKey = useMemo(() => {
    if (!trigger) return null;
    if (trigger.type === "text") {
      const q = trigger.q?.trim() || "clothing store";
      const locationParams =
        trigger.lat != null && trigger.lng != null ? `&lat=${trigger.lat}&lng=${trigger.lng}` : "";
      return `/maps/search?q=${encodeURIComponent(q)}${locationParams}`;
    }
    return `/maps/nearby?lat=${trigger.lat}&lng=${trigger.lng}`;
  }, [trigger]);

  const { data, isLoading } = useSWR<Store[]>(swrKey, fetcher, {
    onSuccess: () => setIsSearching(false),
    onError: () => setIsSearching(false),
  });

  const { data: claimedIds } = useSWR<string[]>("/business/claimed-stores", fetcher);
  const claimedStoreIds = useMemo(() => new Set(claimedIds || []), [claimedIds]);

  const stores = data || [];
  const hasInput = searchTerm.trim().length > 0;

  const doSearch = () => {
    if (hasInput) {
      setIsSearching(true);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setTrigger({ type: "text", q: searchTerm, lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          () => setTrigger({ type: "text", q: searchTerm }),
          { enableHighAccuracy: true, timeout: 5000 }
        );
      } else {
        setTrigger({ type: "text", q: searchTerm });
      }
    } else {
      if (!navigator.geolocation) {
        toast.error("Geolocation not supported in your browser");
        return;
      }
      setIsSearching(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setTrigger({ type: "nearby", lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        (err) => {
          setIsSearching(false);
          toast.error("Could not get your location: " + err.message);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  const handleClaim = async (store: Store) => {
    if (!isAuthenticated) {
      toast.error("Please log in to claim a store");
      router.push("/login-business");
      return;
    }
    if (!business) {
      toast.error("No business account found on this login.");
      return;
    }
    setClaimingStoreId(store._id);
    try {
      const { data } = await api.post(`/business/${business._id}/claim-store`, { storeId: store._id });
      toast.success(`${store.name} is now linked to ${business.businessName}!`);
      setUser({ ...user!, businesses: [data.business] });
      router.push("/business/dashboard");
    } catch (err) {
      toast.error(apiError(err, "Failed to claim store"));
    } finally {
      setClaimingStoreId(null);
    }
  };

  const loading = isLoading || isSearching;

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-black tracking-[-0.05em] text-stone-950 mb-2 uppercase">Claim Your Store</h1>
          <p className="text-stone-600">
            Find your store on the map and click it to link it to{" "}
            <strong>{business?.businessName || "your business"}</strong>. One account per store — each store can only
            be claimed once.
          </p>
        </div>

        <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="text"
                placeholder="Search for your store by name or area…"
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
                <>
                  <Search className="w-4 h-4 mr-2" /> Search
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4 mr-2" /> Nearby
                </>
              )}
            </Button>
          </div>
        </div>

        {loading ? (
          <PageLoader />
        ) : stores.length ? (
          <StoreMap
            stores={stores}
            userLocation={userLocation ?? undefined}
            claimedStoreIds={claimedStoreIds}
            onClaimStore={handleClaim}
            claimingStoreId={claimingStoreId}
          />
        ) : (
          <p className="text-center text-stone-500 py-12">
            {trigger
              ? "No stores found. Try a different search or location."
              : "Click Nearby to find stores near you, or search for your store by name."}
          </p>
        )}
      </div>
    </div>
  );
}
