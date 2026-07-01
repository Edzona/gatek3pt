import type { BusinessRole } from "@/lib/types";

export const canManageStock = (role?: BusinessRole) =>
  !!role && ["owner", "admin", "manager", "stock_clerk"].includes(role);

export const canPostToFeed = (role?: BusinessRole) =>
  !!role && ["owner", "admin", "manager"].includes(role);

export const canManageTeamAndProfile = (role?: BusinessRole) =>
  !!role && ["owner", "admin"].includes(role);

export const roleLabels: Record<BusinessRole, string> = {
  owner: "Owner",
  admin: "Admin",
  manager: "Manager",
  stock_clerk: "Stock Clerk",
};
