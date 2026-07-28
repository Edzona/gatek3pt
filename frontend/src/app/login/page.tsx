"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import api, { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";
import type { Business } from "@/lib/types";

const loginBusiness = (payload: { email: string; password: string }) =>
  api.post("/business/login", payload);

type AccountType = "individual" | "business";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    const type = searchParams.get("type");
    if (type === "business") setAccountType("business");
  }, [searchParams]);

  const isBusiness = accountType === "business";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsVerification(false);
    try {
      if (isBusiness) {
        const { data } = await loginBusiness({ email, password });
        setAuth(data.user, data.token, false);
        toast.success("Welcome back!");
        const firstBusiness = data.user.businesses?.[0] as Business | undefined;
        router.push(firstBusiness && !firstBusiness.store ? "/claim-store" : "/business/dashboard");
        return;
      }

      const { data } = await api.post("/auth/login", { email, password });
      setAuth(data.user, data.token, data.isAdmin);
      toast.success("Welcome back!");
      router.push("/dashboard");
    } catch (err: unknown) {
      const isAxios = (err as { response?: { data?: { emailVerificationRequired?: boolean } } })
        ?.response?.data?.emailVerificationRequired;
      if (isAxios) setNeedsVerification(true);
      toast.error(apiError(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await api.post("/auth/resend-verification", { email });
      toast.success("Verification email sent. Check your inbox.");
    } catch (err) {
      toast.error(apiError(err, "Could not resend email"));
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-md bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8">
        <Link href="/" className="block text-3xl font-black tracking-[-0.05em] text-stone-950 text-center mb-2">
          gatek3pt
        </Link>
        <h1 className="text-xl font-black text-center mb-6 uppercase tracking-[-0.02em]">
          {isBusiness ? "Business sign in" : "Welcome back"}
        </h1>

        <div className="mb-4">
          <label className="block text-sm font-semibold text-stone-700 mb-1">Account Type</label>
          <div className="flex rounded-xl border border-brand-200 bg-surface-light p-1 gap-1">
            <button
              type="button"
              onClick={() => setAccountType("individual")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
                !isBusiness
                  ? "bg-brand-700 text-white shadow-sm"
                  : "text-stone-600 hover:bg-brand-100"
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              onClick={() => setAccountType("business")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
                isBusiness
                  ? "bg-brand-700 text-white shadow-sm"
                  : "text-stone-600 hover:bg-brand-100"
              }`}
            >
              Business
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">
              {isBusiness ? "Owner email" : "Email"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder={isBusiness ? "owner@business.com" : "you@example.com"}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" isLoading={loading} className="w-full">
            Sign in
          </Button>
        </form>

        {needsVerification && !isBusiness && (
          <button
            onClick={resend}
            className="mt-4 w-full text-sm text-brand-700 font-semibold hover:underline"
          >
            Resend verification email
          </button>
        )}

        <p className='mt-6 text-center text-sm text-stone-600'>
          No account?{' '}
          <Link href='/register' className='text-stone-950 font-bold hover:underline'>
            Create one
          </Link>
          {' '}—{' '}
          <Link href='/forgot-password' className='text-stone-950 font-bold hover:underline'>
            Forgot password?
          </Link>
        </p>
      </div>
    </main>
  );
}
