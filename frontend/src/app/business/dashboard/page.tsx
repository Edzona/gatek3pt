"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { LayoutDashboard, Shirt, Megaphone, UserCog, Settings } from "lucide-react";
import { fetcher } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageLoader } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";
import type { Business } from "@/lib/types";
import OverviewTab from "@/components/business/OverviewTab";
import StockTab from "@/components/business/StockTab";
import PostsTab from "@/components/business/PostsTab";
import TeamTab from "@/components/business/TeamTab";
import ProfileTab from "@/components/business/ProfileTab";
import { canManageStock, canPostToFeed, canManageTeamAndProfile } from "@/components/business/permissions";

type Tab = "overview" | "stock" | "posts" | "team" | "profile";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "stock", label: "Stock", icon: Shirt },
  { id: "posts", label: "Posts", icon: Megaphone },
  { id: "team", label: "Team", icon: UserCog },
  { id: "profile", label: "Profile", icon: Settings },
];

function DashboardContent() {
  const { ready } = useRequireAuth("/login-business");
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") as Tab) || "overview";

  const { data: myBusinesses, isLoading, mutate } = useSWR<Business[]>(
    ready ? "/business/my-businesses" : null,
    fetcher
  );

  if (!ready || isLoading) return <PageLoader />;

  const business = myBusinesses?.[0];

  if (!business) {
    return (
      <div className="min-h-screen bg-surface-light flex items-center justify-center px-4">
        <div className="max-w-md text-center bg-surface/90 border border-brand-200/70 rounded-3xl shadow-soft p-8">
          <h1 className="text-xl font-black uppercase tracking-[-0.02em] mb-2">No business account found</h1>
          <p className="text-stone-600 mb-6">
            You&apos;re not the owner or a team member of any business yet.
          </p>
          <Link href="/register" className="text-stone-950 font-bold hover:underline">
            Create a business account
          </Link>
        </div>
      </div>
    );
  }

  const role = business.myRole;
  const visibleTabs = TABS.filter((t) => {
    if (t.id === "stock") return canManageStock(role);
    if (t.id === "posts") return canPostToFeed(role) || true; // everyone can view posts, form is gated inside
    if (t.id === "team" || t.id === "profile") return canManageTeamAndProfile(role);
    return true;
  });

  const setTab = (t: Tab) => router.push(`/business/dashboard?tab=${t}`);

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 border-b border-brand-200/70">
          {visibleTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors",
                tab === id
                  ? "bg-stone-950 text-surface-light"
                  : "text-stone-600 hover:bg-brand-100 hover:text-stone-950"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {tab === "overview" && <OverviewTab business={business} />}
        {tab === "stock" && canManageStock(role) && <StockTab businessId={business._id} canEdit={canManageStock(role)} />}
        {tab === "posts" && <PostsTab businessId={business._id} canPost={canPostToFeed(role)} />}
        {tab === "team" && canManageTeamAndProfile(role) && (
          <TeamTab business={business} onUpdated={() => mutate()} />
        )}
        {tab === "profile" && canManageTeamAndProfile(role) && (
          <ProfileTab
            business={business}
            onUpdated={(updated) =>
              mutate((prev) => prev?.map((b) => (b._id === updated._id ? { ...updated, myRole: role } : b)), {
                revalidate: false,
              })
            }
          />
        )}
      </div>
    </div>
  );
}

export default function BusinessDashboardPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DashboardContent />
    </Suspense>
  );
}
