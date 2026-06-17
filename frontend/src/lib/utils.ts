import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Backend `priceRange` is a string enum (e.g. "$$", "¥¥¥", "Free", "Unknown").
 * Render it directly; normalize the "Unknown" case to an em dash.
 */
export function formatPriceRange(priceRange?: string): string {
  if (!priceRange || priceRange === "Unknown") return "—";
  return priceRange;
}

export function getRatingColor(rating: number): string {
  if (rating >= 4.5) return "#10b981"; // emerald-500
  if (rating >= 4.0) return "#6366f1"; // brand-500
  if (rating >= 3.0) return "#f59e0b"; // amber-500
  return "#6b7280"; // gray-500
}

export function initials(name?: string): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
