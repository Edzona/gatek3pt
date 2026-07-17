"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";
import Avatar from "@/components/ui/Avatar";
import {
  Compass,
  Trophy,
  Rss,
  Users,
  Shield,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Shirt,
  Megaphone,
  UserCog,
} from "lucide-react";
import { useState } from "react";
import type { Business } from "@/lib/types";

const individualLinks = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/rankings", label: "Rankings", icon: Trophy },
  { href: "/feed", label: "Feed", icon: Rss },
  { href: "/friends", label: "Friends", icon: Users },
];

const businessLinks = [
  { href: "/business/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/business/feed", label: "Feed", icon: Rss },
];

export default function NavBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuthStore();

  const isBusinessAccount = user?.userType === "business" || (Array.isArray(user?.businesses) && user.businesses.length > 0);

  // Fetch businesses for both business accounts (to get business name) and staff users
  const { data: myBusinesses } = useSWR<Business[]>(
    isAuthenticated && isBusinessAccount ? "/business/my-businesses" : null,
    fetcher
  );
  const hasStaffAccess = !!myBusinesses?.length;

  // For business account owners (userType === "business"), display the business name instead of owner name
  // Individual users (including staff) see their own name
  const displayName = user?.userType === "business" && myBusinesses?.[0]?.businessName
    ? myBusinesses[0].businessName
    : user?.name;

  // Hide nav on auth/landing pages
  if (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/verify-business")
  ) {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const links = isBusinessAccount
    ? businessLinks
    : hasStaffAccess
    ? [...individualLinks, { href: "/business/dashboard", label: "Dashboard", icon: LayoutDashboard }]
    : individualLinks;

  // Tab links share the /business/dashboard path but differ by ?tab=, so
  // pathname.startsWith(href) alone can't tell them apart.
  const isLinkActive = (href: string) => {
    const [path, query] = href.split("?");
    if (!pathname.startsWith(path)) return false;
    const tab = new URLSearchParams(query).get("tab");
    return tab ? searchParams.get("tab") === tab : !searchParams.get("tab");
  };

  const profileHref = isBusinessAccount ? "/business/dashboard" : "/profile";

  return (
    <header className="sticky top-0 z-40 bg-surface-light/85 backdrop-blur-md border-b border-brand-200/70">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/discover" className="text-2xl font-black tracking-[-0.05em] text-stone-950">
          gatek3pt
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold tracking-[0.01em] transition-colors",
                isLinkActive(href)
                  ? "bg-stone-950 text-surface-light"
                  : "text-stone-600 hover:bg-brand-100 hover:text-stone-950"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold tracking-[0.01em] transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-stone-950 text-surface-light"
                  : "text-stone-600 hover:bg-brand-100 hover:text-stone-950"
              )}
            >
              <Shield className="w-4 h-4" />
              Admin
            </Link>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link href={profileHref} className="flex items-center gap-2">
                <Avatar name={displayName} src={user?.avatarUrl} size="sm" />
              </Link>
              <button
                onClick={handleLogout}
                className="text-stone-500 hover:text-red-900 p-2 rounded-full hover:bg-brand-100"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 rounded-full bg-stone-950 text-surface-light text-sm font-semibold"
            >
              Sign in
            </Link>
          )}
        </div>

        <button
          className="md:hidden p-2 text-stone-800"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-brand-200/70 bg-surface-light px-4 py-3 space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold",
                isLinkActive(href)
                  ? "bg-stone-950 text-surface-light"
                  : "text-stone-700 hover:bg-brand-100"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <Link
            href={profileHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-brand-100"
          >
            <Avatar name={displayName} src={user?.avatarUrl} size="sm" />
            Profile
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-brand-100"
            >
              <Shield className="w-4 h-4" />
              Admin
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-red-900 w-full"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        </div>
      )}
    </header>
  );
}
