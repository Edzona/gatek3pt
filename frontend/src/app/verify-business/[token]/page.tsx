"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import api, { apiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

export default function VerifyBusinessPage() {
  const params = useParams<{ token: string }>();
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
        const { data } = await api.post(`/business/verify-business/${token}`);
        if (cancelled) return;
        setStatus("success");
        setMessage(data.message || "Business verified!");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setMessage(apiError(err, "Verification failed or link expired."));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-soft p-8 text-center">
        <Link href="/" className="block text-3xl font-extrabold gradient-text mb-6">
          gatek3pt
        </Link>

        {status === "loading" && (
          <div className="flex flex-col items-center gap-4">
            <Spinner />
            <p className="text-gray-600">Verifying your business…</p>
          </div>
        )}

        {status === "success" && (
          <>
            <h1 className="text-2xl font-bold mb-3">Business verified!</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link href="/login?type=business">
              <Button className="w-full">Sign in to your business</Button>
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <h1 className="text-2xl font-bold mb-3">Verification failed</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link href="/login?type=business">
              <Button variant="secondary" className="w-full">
                Back to business sign in
              </Button>
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
