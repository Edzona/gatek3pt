"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import api, { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

export default function VerifyEmailPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = params?.token;
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        if (cancelled) return;
        if (data.token && data.user) {
          setAuth(data.user, data.token, data.isAdmin);
        }
        setStatus("success");
        setMessage(data.message || "Email verified!");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setMessage(apiError(err, "Verification failed or link expired."));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params, setAuth]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-soft p-8 text-center">
        <Link href="/" className="block text-3xl font-extrabold gradient-text mb-6">
          gatek3pt
        </Link>

        {status === "loading" && (
          <div className="flex flex-col items-center gap-4">
            <Spinner />
            <p className="text-gray-600">Verifying your email…</p>
          </div>
        )}

        {status === "success" && (
          <>
            <h1 className="text-2xl font-bold mb-3">You&apos;re all set!</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Button className="w-full" onClick={() => router.push("/dashboard")}>
              Go to gatek3pt
            </Button>
          </>
        )}

        {status === "error" && (
          <>
            <h1 className="text-2xl font-bold mb-3">Verification failed</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link href="/login">
              <Button variant="secondary" className="w-full">
                Back to sign in
              </Button>
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
