"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Search } from "lucide-react";
import { fetcher } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import Avatar from "@/components/ui/Avatar";
import { PageLoader } from "@/components/ui/Spinner";
import type { User } from "@/lib/types";

export default function UsersPage() {
  const { ready } = useRequireAuth();
  const { data: users, isLoading } = useSWR<User[]>(ready ? "/users" : null, fetcher);
  const [q, setQ] = useState("");

  if (!ready) return <PageLoader />;

  const filtered = (users || []).filter(
    (u) =>
      u.name?.toLowerCase().includes(q.toLowerCase()) ||
      u.location?.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold gradient-text mb-6">Community</h1>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people…"
            className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {isLoading ? (
          <PageLoader />
        ) : (
          <div className="space-y-3">
            {filtered.map((u) => (
              <Link
                key={u._id}
                href={`/users/${u._id}`}
                className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-3 hover:shadow-lifted transition-shadow"
              >
                <Avatar name={u.name} src={u.avatarUrl} />
                <div>
                  <p className="font-semibold">
                    {u.name}
                    {u.role === "admin" && (
                      <span className="ml-2 text-xs px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full">
                        admin
                      </span>
                    )}
                  </p>
                  {u.location && <p className="text-sm text-gray-500">{u.location}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
