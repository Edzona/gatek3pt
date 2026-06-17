"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Trash2, Shield, ShieldOff } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Avatar from "@/components/ui/Avatar";
import RatingBadge from "@/components/ui/RatingBadge";
import { PageLoader } from "@/components/ui/Spinner";
import type { Review, User } from "@/lib/types";

type Tab = "users" | "reviews";

export default function AdminPage() {
  const router = useRouter();
  const { isAdmin, isAuthenticated } = useAuthStore();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("users");

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) {
      router.replace("/discover");
    } else {
      setReady(true);
    }
  }, [isAuthenticated, isAdmin, router]);

  const { data: users, mutate: mutateUsers } = useSWR<User[]>(ready ? "/users" : null, fetcher);
  const { data: reviews, mutate: mutateReviews } = useSWR<Review[]>(
    ready && tab === "reviews" ? "/reviews" : null,
    fetcher
  );

  if (!ready) return <PageLoader />;

  const setRole = async (userId: string, role: "user" | "admin") => {
    try {
      await api.put(`/users/${userId}`, { role });
      toast.success(`Role set to ${role}`);
      mutateUsers();
    } catch (err) {
      toast.error(apiError(err, "Could not update role"));
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm("Delete this user and all their reviews?")) return;
    try {
      await api.delete(`/users/${userId}`);
      toast.success("User deleted");
      mutateUsers();
    } catch (err) {
      toast.error(apiError(err, "Could not delete user"));
    }
  };

  const deleteReview = async (reviewId: string) => {
    if (!confirm("Delete this review?")) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success("Review deleted");
      mutateReviews();
    } catch (err) {
      toast.error(apiError(err, "Could not delete review"));
    }
  };

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold gradient-text mb-6">Admin</h1>

        <div className="flex gap-2 mb-8">
          {(["users", "reviews"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                tab === t ? "bg-brand-500 text-white shadow-lg" : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "users" && (
          <div className="space-y-3">
            {(users || []).map((u) => (
              <div key={u._id} className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-3">
                <Avatar name={u.name} src={u.avatarUrl} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">
                    {u.name}
                    {u.role === "admin" && (
                      <span className="ml-2 text-xs px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full">
                        admin
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-gray-500 truncate">{u.email}</p>
                </div>
                {u.role === "admin" ? (
                  <button
                    onClick={() => setRole(u._id, "user")}
                    className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                    title="Demote to user"
                  >
                    <ShieldOff className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setRole(u._id, "admin")}
                    className="p-2 rounded-full bg-brand-50 text-brand-600 hover:bg-brand-100"
                    title="Promote to admin"
                  >
                    <Shield className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteUser(u._id)}
                  className="p-2 rounded-full bg-red-50 text-red-500 hover:bg-red-100"
                  title="Delete user"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "reviews" && (
          <div className="space-y-3">
            {(reviews || []).map((r) => {
              const author = typeof r.userId === "string" ? null : r.userId;
              const store = typeof r.storeId === "string" ? null : r.storeId;
              return (
                <div key={r._id} className="bg-white rounded-2xl shadow-soft p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{store?.name || "Store"}</p>
                      <p className="text-sm text-gray-500 truncate">
                        by {author?.name || "Unknown"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RatingBadge rating={r.rating} />
                      <button
                        onClick={() => deleteReview(r._id)}
                        className="p-2 rounded-full bg-red-50 text-red-500 hover:bg-red-100"
                        title="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {r.comment && <p className="text-gray-700 mt-2 text-sm">{r.comment}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
