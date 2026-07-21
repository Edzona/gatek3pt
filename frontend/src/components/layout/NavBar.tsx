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
    <header className="sticky top-0 z-40 win95-taskbar">
      <nav className="max-w-7xl mx-auto px-2 h-14 flex items-center justify-between">
        <Link href="/discover" className="text-xl font-bold font-retro text-black px-2">
          gatek3pt
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "win95-nav-btn",
                isLinkActive(href) && "win95-nav-btn-active"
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
                "win95-nav-btn",
                pathname.startsWith("/admin") && "win95-nav-btn-active"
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
                className="win95-icon-btn"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="win95-btn"
            >
              Sign in
            </Link>
          )}
        </div>

        <button
          className="md:hidden win95-icon-btn"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden bg-win-gray border-t border-white px-4 py-3 space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "win95-nav-btn w-full",
                isLinkActive(href) && "win95-nav-btn-active"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <Link
            href={profileHref}
            onClick={() => setOpen(false)}
            className="win95-nav-btn w-full"
          >
            <Avatar name={displayName} src={user?.avatarUrl} size="sm" />
            Profile
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="win95-nav-btn w-full"
            >
              <Shield className="w-4 h-4" />
              Admin
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="win95-btn w-full"
          >
            <LogOut className="w-4 h-4" />
            Log out
          </button>
        </div>
      )}
    </header>
  );
}
