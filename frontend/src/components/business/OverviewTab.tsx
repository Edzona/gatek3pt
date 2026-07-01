"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import useSWR from "swr";
import { ExternalLink, MapPin, Package, Megaphone, Users } from "lucide-react";
import { fetcher } from "@/lib/api";
import type { Business, Product, BusinessPost, Store } from "@/lib/types";
import { roleLabels } from "./permissions";

export default function OverviewTab({ business }: { business: Business }) {
  const { data: products } = useSWR<Product[]>(`/products/business/${business._id}`, fetcher);
  const { data: posts } = useSWR<BusinessPost[]>(`/business-posts/business/${business._id}`, fetcher);

  const store = typeof business.store === "object" ? (business.store as Store) : null;
  const staffCount = (business.staff?.length || 0) + 1 + (business.admins?.length || 0);

  return (
    <div className="space-y-6">
      <div className="relative rounded-3xl overflow-hidden shadow-soft h-40 bg-brand-100">
        {business.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={business.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 to-transparent" />
        <div className="absolute bottom-4 left-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-surface shadow-lifted overflow-hidden flex items-center justify-center">
            {business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xl font-black">{business.businessName?.[0]}</span>
            )}
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-[-0.03em]">{business.businessName}</h2>
            <p className="text-white/80 text-sm">{roleLabels[business.myRole || "owner"]}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard icon={Package} label="Stock items" value={products?.length ?? "–"} />
        <StatCard icon={Megaphone} label="Posts" value={posts?.length ?? "–"} />
        <StatCard icon={Users} label="Team members" value={staffCount} />
      </div>

      <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-6">
        <h3 className="font-bold text-stone-950 mb-2 flex items-center gap-2">
          <MapPin className="w-4 h-4" /> Store Location
        </h3>
        {store ? (
          <p className="text-stone-600 text-sm">
            {store.name} — {store.address || "No address on file"}
          </p>
        ) : (
          <p className="text-stone-600 text-sm">
            No store claimed yet.{" "}
            <Link href="/claim-store" className="font-bold text-stone-950 hover:underline">
              Claim your store
            </Link>
          </p>
        )}
      </div>

      <Link
        href={`/business/${business._id}`}
        target="_blank"
        className="inline-flex items-center gap-2 text-sm font-semibold text-stone-950 hover:underline"
      >
        View public profile <ExternalLink className="w-4 h-4" />
      </Link>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
}) {
  return (
    <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-4">
      <Icon className="w-5 h-5 text-stone-500 mb-2" />
      <p className="text-2xl font-black text-stone-950">{value}</p>
      <p className="text-xs text-stone-500 font-semibold uppercase tracking-wide">{label}</p>
    </div>
  );
}
