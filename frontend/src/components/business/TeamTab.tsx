"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { UserPlus, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import type { Business, User } from "@/lib/types";
import { roleLabels } from "./permissions";

export default function TeamTab({ business, onUpdated }: { business: Business; onUpdated: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"manager" | "stock_clerk">("stock_clerk");
  const [adding, setAdding] = useState(false);

  const owner = typeof business.owner === "object" ? (business.owner as Partial<User>) : null;

  const addStaff = async () => {
    if (!email.trim()) {
      toast.error("Enter an email");
      return;
    }
    setAdding(true);
    try {
      await api.post(`/business/${business._id}/staff`, { email, role });
      toast.success("Staff member added");
      setEmail("");
      onUpdated();
    } catch (err) {
      toast.error(apiError(err, "Could not add staff"));
    } finally {
      setAdding(false);
    }
  };

  const updateRole = async (userId: string, newRole: "manager" | "stock_clerk") => {
    try {
      await api.put(`/business/${business._id}/staff/${userId}`, { role: newRole });
      toast.success("Role updated");
      onUpdated();
    } catch (err) {
      toast.error(apiError(err, "Could not update role"));
    }
  };

  const removeStaff = async (userId: string) => {
    if (!confirm("Remove this team member?")) return;
    try {
      await api.delete(`/business/${business._id}/staff/${userId}`);
      toast.success("Removed");
      onUpdated();
    } catch (err) {
      toast.error(apiError(err, "Could not remove"));
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold text-stone-950">Team &amp; Work Accounts</h3>

      <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-5">
        <div className="flex items-center gap-3 mb-4">
          <Avatar name={owner?.name} src={owner?.avatarUrl} size="sm" />
          <div>
            <p className="font-semibold text-sm text-stone-900">{owner?.name || "Owner"}</p>
            <p className="text-xs text-stone-500">{roleLabels.owner}</p>
          </div>
        </div>

        {business.staff?.map((entry) => {
          const staffUser = typeof entry.user === "object" ? (entry.user as Partial<User>) : null;
          const userId = typeof entry.user === "object" ? (entry.user as { _id: string })._id : entry.user;
          return (
            <div key={userId} className="flex items-center gap-3 py-2 border-t border-brand-200/70">
              <Avatar name={staffUser?.name} src={staffUser?.avatarUrl} size="sm" />
              <div className="flex-1">
                <p className="font-semibold text-sm text-stone-900">{staffUser?.name || staffUser?.email || "Staff"}</p>
                <p className="text-xs text-stone-500">{staffUser?.email}</p>
              </div>
              <select
                value={entry.role}
                onChange={(e) => updateRole(userId, e.target.value as "manager" | "stock_clerk")}
                className="text-sm px-2 py-1 rounded-lg border border-brand-200 bg-surface-light"
              >
                <option value="manager">Manager (stock + posts)</option>
                <option value="stock_clerk">Stock Clerk (stock only)</option>
              </select>
              <button onClick={() => removeStaff(userId)} aria-label="Remove">
                <Trash2 className="w-4 h-4 text-red-700" />
              </button>
            </div>
          );
        })}

        {!business.staff?.length && <p className="text-sm text-stone-500 pt-2">No work accounts added yet.</p>}
      </div>

      <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-5 space-y-3">
        <h4 className="font-bold text-sm text-stone-900">Add a work account</h4>
        <p className="text-xs text-stone-500">
          The person must already have a gatek3pt account. Managers can update stock and post to the feed; Stock
          Clerks can only update stock.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="email"
            placeholder="staff@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "manager" | "stock_clerk")}
            className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light"
          >
            <option value="manager">Manager</option>
            <option value="stock_clerk">Stock Clerk</option>
          </select>
          <Button onClick={addStaff} isLoading={adding} size="sm">
            <UserPlus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>
    </div>
  );
}
