"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Superseded by the account type switch on /login. Kept as a redirect so old
// links/bookmarks still work.
export default function LoginBusinessRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/login?type=business");
  }, [router]);
  return null;
}
