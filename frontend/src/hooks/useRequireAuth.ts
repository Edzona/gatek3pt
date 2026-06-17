"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

/**
 * Client-side guard: redirects to /login if not authenticated.
 * Returns `ready` once the auth state has been read (post-hydration).
 */
export function useRequireAuth(redirectTo = "/login") {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace(redirectTo);
    } else {
      setReady(true);
    }
  }, [isAuthenticated, redirectTo, router]);

  return { ready, isAuthenticated };
}
