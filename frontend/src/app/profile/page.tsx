"use client";

import { useState, useEffect, useRef } from "react";
import useSWR from "swr";
import { Camera, Save } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/authStore";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ReviewCard from "@/components/reviews/ReviewCard";
import { PageLoader } from "@/components/ui/Spinner";
import type { Review, User } from "@/lib/types";

export default function ProfilePage() {
  const { ready } = useRequireAuth();
  const setUser = useAuthStore((s) => s.setUser);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: me, mutate } = useSWR<User>(ready ? "/users/me" : null, fetcher);
  const { data: reviews } = useSWR<Review[]>(ready ? "/users/me/reviews" : null, fetcher);

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (me) {
      setName(me.name || "");
      setBio(me.bio || "");
      setLocation(me.location || "");
    }
  }, [me]);

  if (!ready) return <PageLoader />;

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put("/users/me", { name, bio, location });
      setUser(data);
      mutate(data, false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(apiError(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const form = new FormData();
      form.append("avatar", file);
      const { data } = await api.put("/users/me/avatar", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUser(data);
      mutate(data, false);
      toast.success("Avatar updated");
    } catch (err) {
      toast.error(apiError(err, "Could not upload avatar"));
    }
  };

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="bg-white rounded-3xl shadow-soft p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <Avatar name={me?.name} src={me?.avatarUrl} size="xl" />
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 rounded-full bg-brand-500 text-white shadow-lg hover:bg-brand-600"
                aria-label="Change avatar"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={uploadAvatar}
                className="hidden"
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{me?.name}</h1>
              <p className="text-gray-500">{me?.email}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                maxLength={280}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <Button onClick={save} isLoading={saving} className="flex items-center gap-2">
              <Save className="w-4 h-4" /> Save changes
            </Button>
          </div>
        </div>

        <section>
          <h2 className="text-xl font-bold mb-4">
            My reviews {reviews ? `(${reviews.length})` : ""}
          </h2>
          {reviews && reviews.length ? (
            <div className="space-y-4">
              {reviews.map((r) => (
                <ReviewCard key={r._id} review={r} showStore />
              ))}
            </div>
          ) : (
            <p className="text-gray-500 py-4">No reviews yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
