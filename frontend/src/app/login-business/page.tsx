"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import api, { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";
import type { Business } from "@/lib/types";

export default function LoginBusinessPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/business/login", { email, password });
      setAuth(data.user, data.token, false);
      toast.success("Welcome back!");
      const firstBusiness = data.user.businesses?.[0] as Business | undefined;
      router.push(firstBusiness && !firstBusiness.store ? "/claim-store" : "/business/dashboard");
    } catch (err) {
      toast.error(apiError(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-md bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8">
        <Link href="/" className="block text-3xl font-black tracking-[-0.05em] text-stone-950 text-center mb-2">
          gatek3pt
        </Link>
        <h1 className="text-xl font-black text-center mb-6 uppercase tracking-[-0.02em]">Business sign in</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder="owner@business.com"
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

        <p className="mt-6 text-center text-sm text-stone-600">
          No business account?{" "}
          <Link href="/register-business" className="text-stone-950 font-bold hover:underline">
            Create one
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-stone-600">
          Not a business?{" "}
          <Link href="/login" className="text-stone-950 font-bold hover:underline">
            Sign in as an individual
          </Link>
        </p>
      </div>
    </main>
  );
}
