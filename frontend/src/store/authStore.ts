import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, isAdmin?: boolean) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAdmin: false,
      isAuthenticated: false,
      setAuth: (user, token, isAdmin = false) =>
        set({ user, token, isAdmin, isAuthenticated: true }),
      setUser: (user) => set({ user }),
      logout: () =>
        set({ user: null, token: null, isAdmin: false, isAuthenticated: false }),
    }),
    {
      name: "auth-storage",
    }
  )
);
