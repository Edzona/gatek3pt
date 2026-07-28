"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useState, useCallback, useMemo, useEffect } from "react";
import Map, { Marker, Popup, NavigationControl, GeolocateControl } from "react-map-gl";
import { motion } from "framer-motion";
import { MapPin, Star, ArrowRight, Building2 } from "lucide-react";
import { cn, getRatingColor, formatPriceRange } from "@/lib/utils";
import type { Store, Business } from "@/lib/types";
import { useRouter } from "next/navigation";

function getRegion(lat: number, lng: number): 'japan' | 'usa' | null {
  if (lat >= 20 && lat <= 46 && lng >= 122 && lng <= 146) return 'japan';
  if (lat >= 24 && lat <= 49 && lng >= -125 && lng <= -66) return 'usa';
  return null;
}

interface StoreMapProps {
  stores: Store[];
  initialCenter?: { lat: number; lng: number };
  userLocation?: { lat: number; lng: number };
  onStoreSelect?: (store: Store) => void;
  className?: string;
  /** Store IDs that are already claimed by a business — rendered greyed-out and unclaimable. */
  claimedStoreIds?: Set<string>;
  /** When provided, the popup shows a "Claim this store" button instead of "Review". */
  onClaimStore?: (store: Store) => void;
  /** Store ID currently being claimed (shows a loading state on its button). */
  claimingStoreId?: string | null;
  /** Businesses linked to stores - used to show "View Business" button */
  businesses?: Business[];
  /** Controlled selected store for opening the popup from outside (e.g. search results). */
  selectedStore?: Store | null;
  /** Called when the selected store changes (marker click or popup close). */
  onSelectedStoreChange?: (store: Store | null) => void;
}

export default function StoreMap({
  stores,
  initialCenter = { lat: 34.0522, lng: -118.2437 },
  userLocation,
  onStoreSelect,
  className,
  claimedStoreIds,
  onClaimStore,
  claimingStoreId,
  businesses,
  selectedStore: controlledSelected,
  onSelectedStoreChange,
}: StoreMapProps) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const router = useRouter();
  const isControlled = controlledSelected !== undefined;
  const [internalSelected, setInternalSelected] = useState<Store | null>(null);
  const selectedStore = isControlled ? controlledSelected : internalSelected;

  const setSelectedStore = useCallback(
    (store: Store | null) => {
      if (isControlled) {
        onSelectedStoreChange?.(store);
      } else {
        setInternalSelected(store);
      }
    },
    [isControlled, onSelectedStoreChange]
  );

  const [viewState, setViewState] = useState({
    latitude: initialCenter.lat,
    longitude: initialCenter.lng,
    zoom: 12,
  });

  const [mapStyle, setMapStyle] = useState("mapbox://styles/mapbox/light-v11");

  const region = useMemo(() => {
    const target = stores[0] ?? selectedStore;
    const lat = target?.latitude ?? initialCenter.lat;
    const lng = target?.longitude ?? initialCenter.lng;
    return getRegion(lat, lng);
  }, [stores, selectedStore, initialCenter]);

  const actionColorClass = useMemo(() => {
    if (region === 'japan') return 'bg-red-600 text-white hover:bg-red-700';
    if (region === 'usa') return 'bg-white text-blue-600 border-2 border-red-600 hover:bg-gray-100';
    return 'bg-brand-500 text-white hover:bg-brand-600';
  }, [region]);

  // Find the business linked to the selected store
  const linkedBusiness = useMemo(() => {
    if (!selectedStore || !businesses) return null;
    return businesses.find((b) => {
      const storeId = typeof b.store === "object" ? b.store?._id : b.store;
      return storeId === selectedStore._id;
    });
  }, [selectedStore, businesses]);

  // Recenter when the first store changes (e.g. after a search)
  useEffect(() => {
    if (stores.length) {
      setViewState((prev) => ({
        ...prev,
        latitude: stores[0].latitude,
        longitude: stores[0].longitude,
      }));
    }
  }, [stores]);

  // Fly to a store selected from outside (e.g. dashboard search results)
  useEffect(() => {
    if (controlledSelected?.latitude != null && controlledSelected?.longitude != null) {
      setViewState((prev) => ({
        ...prev,
        latitude: controlledSelected.latitude,
        longitude: controlledSelected.longitude,
        zoom: 15,
      }));
    }
  }, [controlledSelected]);

  const handleMarkerClick = useCallback(
    (store: Store) => {
      setSelectedStore(store);
    },
    [setSelectedStore]
  );

  const markers = useMemo(
    () =>
      stores
        .filter((s) => s.latitude && s.longitude)
        .map((store, index) => {
          const isClaimed = claimedStoreIds?.has(store._id);
          return (
            <Marker
              key={store._id}
              latitude={store.latitude}
              longitude={store.longitude}
              anchor="center"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                handleMarkerClick(store);
              }}
            >
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 400,
                  damping: 20,
                  delay: Math.min(index * 0.03, 0.9),
                }}
                className={cn(
                  "relative flex items-center justify-center w-10 h-10 rounded-full shadow-lg cursor-pointer transition-transform hover:scale-110",
                  (() => {
                    if (isClaimed) return 'bg-gray-300 text-gray-500';
                    if (region === 'japan') return 'bg-red-600 text-white';
                    if (region === 'usa') return 'bg-white text-blue-600 border-2 border-red-600';
                    if (store.rating && store.rating >= 4) return 'bg-brand-500 text-white';
                    return 'bg-white text-gray-700';
                  })()
                )}
              >
                <MapPin className="w-5 h-5" />
                {!!store.rating && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-[10px] font-bold flex items-center justify-center shadow-sm text-gray-900">
                    {store.rating.toFixed(1)}
                  </span>
                )}
              </motion.div>
            </Marker>
          );
        }),
    [stores, handleMarkerClick, claimedStoreIds, region]
  );

  if (!token) {
    return (
      <div
        className={cn(
          "flex items-center justify-center h-[60vh] rounded-3xl bg-gray-100 text-center px-6",
          className
        )}
      >
        <p className="text-gray-500 max-w-sm">
          Map unavailable. Set <code className="font-mono">NEXT_PUBLIC_MAPBOX_TOKEN</code> in
          your <code className="font-mono">.env.local</code> to enable the map.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full h-[60vh] rounded-3xl overflow-hidden", className)}>
      <Map
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        mapStyle={mapStyle}
        mapboxAccessToken={token}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" />
        <GeolocateControl position="top-right" />
        {markers}
        {userLocation && (
          <Marker latitude={userLocation.lat} longitude={userLocation.lng} anchor="center">
            <div className="relative flex items-center justify-center">
              <span className="absolute inline-flex h-6 w-6 rounded-full bg-blue-400 opacity-75 animate-ping" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-blue-600 border-2 border-white" />
            </div>
          </Marker>
        )}

        {selectedStore && (
          <Popup
            latitude={selectedStore.latitude}
            longitude={selectedStore.longitude}
            anchor="bottom"
            onClose={() => setSelectedStore(null)}
            closeButton
            closeOnClick={false}
            offset={20}
          >
            <div className="p-3 min-w-[220px]">
              <h3 className="font-bold text-base text-gray-900 mb-1">
                {selectedStore.name}
              </h3>
              <p className="text-sm text-gray-500 mb-3">{selectedStore.address}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {!!selectedStore.rating && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: `${getRatingColor(selectedStore.rating)}20`,
                      color: getRatingColor(selectedStore.rating),
                    }}
                  >
                    <Star className="w-3 h-3 fill-current" />
                    {selectedStore.rating.toFixed(1)}
                  </span>
                )}
                {selectedStore.category && (
                  <span className="px-2 py-1 bg-gray-100 rounded-full text-xs text-gray-700">
                    {selectedStore.category}
                  </span>
                )}
                <span className="px-2 py-1 bg-gray-100 rounded-full text-xs text-gray-700">
                  {formatPriceRange(selectedStore.priceRange)}
                </span>
              </div>
              {onClaimStore ? (
                claimedStoreIds?.has(selectedStore._id) ? (
                  <p className="mt-3 w-full text-center text-xs font-medium text-gray-500 bg-gray-100 rounded-lg py-2">
                    Already claimed by another business
                  </p>
                ) : (
                  <button
                    onClick={() => onClaimStore(selectedStore)}
                    disabled={claimingStoreId === selectedStore._id}
                    className={cn(
                      "mt-3 w-full flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-60 transition-colors",
                      actionColorClass
                    )}
                  >
                    {claimingStoreId === selectedStore._id ? "Claiming…" : "Claim this store"}
                  </button>
                )
              ) : (
                <div className="mt-3 flex gap-2">
                  {onStoreSelect && (
                    <button
                      onClick={() => onStoreSelect(selectedStore)}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        actionColorClass
                      )}
                    >
                      Review <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  {linkedBusiness && (
                    <button
                      onClick={() => router.push(`/business/${linkedBusiness._id}`)}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors"
                    >
                      <Building2 className="w-4 h-4" /> View Business
                    </button>
                  )}
                </div>
              )}
            </div>
          </Popup>
        )}
      </Map>

      <div className="absolute top-3 left-3 z-10 flex gap-1">
        {[
          { id: "mapbox://styles/mapbox/light-v11", label: "Light" },
          { id: "mapbox://styles/mapbox/dark-v11", label: "Dark" },
          { id: "mapbox://styles/mapbox/satellite-streets-v12", label: "Sat" },
        ].map((s) => (
          <button
            key={s.id}
            onClick={() => setMapStyle(s.id)}
            className={cn("win95-tab", mapStyle === s.id && "win95-tab-active")}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
