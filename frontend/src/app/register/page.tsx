"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import api, { apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";

const BUSINESS_TYPES = ["Vintage", "Streetwear", "Luxury", "Sneakers", "Thrift", "Accessories", "Other"];

type AccountType = "individual" | "business";

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isBusiness = accountType === "business";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isBusiness) {
        const { data } = await api.post("/business/register", {
          name,
          email,
          password,
          businessName,
          businessEmail,
          businessPhone,
          businessType,
        });
        setSubmitted(true);
        toast.success(data.message || "Check your email to verify your account.");
        return;
      }

      const { data } = await api.post("/auth/register", { name, email, password });
      // Admins are auto-verified and receive a token immediately.
      if (data.token && data.user) {
        setAuth(data.user, data.token, data.isAdmin);
        toast.success("Account created!");
        router.push("/dashboard");
        return;
      }
      // Regular users must verify their email first.
      setSubmitted(true);
      toast.success(data.message || "Check your email to verify your account.");
    } catch (err) {
      toast.error(apiError(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
        <div className="w-full max-w-md bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8 text-center">
          <h1 className="text-2xl font-black mb-3 uppercase tracking-[-0.02em]">Check your inbox</h1>
          <p className="text-stone-600 mb-6">
            {isBusiness ? (
              <>
                We sent verification links to <strong>{email}</strong> and <strong>{businessEmail}</strong>. Verify
                both, then sign in and claim your store on the map.
              </>
            ) : (
              <>
                We sent a verification link to <strong>{email}</strong>. Click it to activate
                your account, then sign in.
              </>
            )}
          </p>
          <Link href={isBusiness ? "/login-business" : "/login"}>
            <Button className="w-full">Back to sign in</Button>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface-light px-4">
      <div className="w-full max-w-md bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8">
        <Link href="/" className="block text-3xl font-black tracking-[-0.05em] text-stone-950 text-center mb-2">
          gatek3pt
        </Link>
        <h1 className="text-xl font-black text-center mb-6 uppercase tracking-[-0.02em]">Create your account</h1>

        <div className="mb-4">
          <label className="block text-sm font-semibold text-stone-700 mb-1">Account Type</label>
          <select
            value={accountType}
            onChange={(e) => setAccountType(e.target.value as AccountType)}
            className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
          >
            <option value="individual">Individual</option>
            <option value="business">Business (store owner)</option>
          </select>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">
              {isBusiness ? "Your Full Name" : "Name"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">
              {isBusiness ? "Your Email" : "Email"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
              placeholder="••••••••"
            />
          </div>

          {isBusiness && (
            <>
              <hr className="border-brand-200/70 my-2" />

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Business Email</label>
                <input
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Business Phone</label>
                <input
                  type="tel"
                  value={businessPhone}
                  onChange={(e) => setBusinessPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-1">Business Type</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                >
                  {BUSINESS_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-xs text-stone-500">
                After verifying, you&apos;ll pick your store on the map to link it to this account.
              </p>
            </>
          )}

          <Button type="submit" isLoading={loading} className="w-full">
            {isBusiness ? "Create Business Account" : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link href={isBusiness ? "/login-business" : "/login"} className="text-stone-950 font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
