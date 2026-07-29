"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Superseded by the "Account Type" dropdown on /register. Kept as a
// redirect so old links/bookmarks still work.
export default function RegisterBusinessRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/register");
  }, [router]);
  return null;
}

