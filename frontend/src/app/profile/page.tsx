"use client";

import Link from "next/link";
import useSWR from "swr";
import { MapPin, Pencil } from "lucide-react";
import { fetcher } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import Avatar from "@/components/ui/Avatar";
import RetroWindow from "@/components/ui/RetroWindow";
import ReviewCard from "@/components/reviews/ReviewCard";
import { PageLoader } from "@/components/ui/Spinner";
import type { Review, User } from "@/lib/types";

export default function ProfilePage() {
  const { ready } = useRequireAuth();
  const { data: me } = useSWR<User>(ready ? "/users/me" : null, fetcher);
  const { data: reviews } = useSWR<Review[]>(ready ? "/users/me/reviews" : null, fetcher);
  const { data: friends } = useSWR<User[]>(ready ? "/friends" : null, fetcher);

  if (!ready) return <PageLoader />;

  const bgStyle = me?.backgroundImage
    ? { backgroundImage: `url(${me.backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }
    : me?.backgroundColor
    ? { backgroundColor: me.backgroundColor }
    : {};

  return (
    <div className={cn("min-h-screen p-4 sm:p-6 lg:p-8", !me?.backgroundImage && !me?.backgroundColor && "bg-win-cream")} style={bgStyle}>
      <div className="max-w-2xl mx-auto space-y-6">
        <RetroWindow title="Profile">
          <div className="bg-white rounded-3xl shadow-soft p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-4">
                <Avatar name={me?.name} src={me?.avatarUrl} size="xl" />
                <div>
                  <h1 className="text-2xl font-bold font-retro">{me?.name}</h1>
                  <p className="text-gray-500">{me?.email}</p>
                  {me?.location && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> {me.location}
                    </p>
                  )}
                </div>
              </div>
              <Link
                href="/profile/edit"
                className="win95-btn inline-flex items-center gap-1 shrink-0"
              >
                <Pencil className="w-4 h-4" /> Edit profile
              </Link>
            </div>
            {me?.bio && <p className="text-gray-700">{me.bio}</p>}
          </div>
        </RetroWindow>

        <RetroWindow title="Friends">
          {friends && friends.length ? (
            <div className="bg-white rounded-3xl shadow-soft p-4 space-y-2">
              {friends.map((f) => (
                <Link
                  key={f._id}
                  href={`/users/${f._id}`}
                  className="flex items-center gap-3 hover:bg-gray-50 p-2 rounded-2xl transition-colors"
                >
                  <Avatar name={f.name} src={f.avatarUrl} size="sm" />
                  <div>
                    <p className="font-semibold">{f.name}</p>
                    {f.location && <p className="text-sm text-gray-500">{f.location}</p>}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 py-4">No friends yet.</p>
          )}
        </RetroWindow>

        <RetroWindow title="Posts">
          {reviews && reviews.length ? (
            <div className="space-y-4">
              {reviews.map((r) => (
                <ReviewCard key={r._id} review={r} showStore />
              ))}
            </div>
          ) : (
            <p className="text-gray-500 py-4">No posts yet.</p>
          )}
        </RetroWindow>
      </div>
    </div>
  );
}
