import { create } from "zustand";
import type { Store } from "@/lib/types";

interface StoreCacheState {
  stores: Record<string, Store>;
  cache: (stores: Store[]) => void;
  get: (id: string) => Store | undefined;
}

/**
 * The backend has no `GET /stores/:id`, so we cache stores seen in Discover
 * (and from review populations) to render the store detail page.
 */
export const useStoreCache = create<StoreCacheState>((set, get) => ({
  stores: {},
  cache: (stores) =>
    set((state) => {
      const next = { ...state.stores };
      stores.forEach((s) => {
        if (s && s._id) next[s._id] = s;
      });
      return { stores: next };
    }),
  get: (id) => get().stores[id],
}));
