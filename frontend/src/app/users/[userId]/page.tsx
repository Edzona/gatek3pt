"use client";

import { useParams } from "next/navigation";
import useSWR from "swr";
import { UserPlus, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/authStore";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import ReviewCard from "@/components/reviews/ReviewCard";
import { PageLoader } from "@/components/ui/Spinner";
import type { Review, User } from "@/lib/types";

export default function UserDetailPage() {
  const { ready } = useRequireAuth();
  const params = useParams<{ userId: string }>();
  const userId = params?.userId as string;
  const me = useAuthStore((s) => s.user);

  const { data: user } = useSWR<User>(ready && userId ? `/users/${userId}` : null, fetcher);
  const { data: reviews } = useSWR<Review[]>(
    ready && userId ? `/users/${userId}/reviews` : null,
    fetcher
  );

  if (!ready) return <PageLoader />;

  const bgStyle = user?.backgroundImage
    ? { backgroundImage: `url(${user.backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }
    : user?.backgroundColor
    ? { backgroundColor: user.backgroundColor }
    : {};

  const isSelf = me?._id === userId;

  const addFriend = async () => {
    try {
      await api.post("/friends/request", { toUserId: userId });
      toast.success("Friend request sent");
    } catch (err) {
      toast.error(apiError(err, "Could not send request"));
    }
  };

  return (
    <div className={cn("min-h-screen", !user?.backgroundImage && !user?.backgroundColor && "bg-surface-light")} style={bgStyle}>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="bg-white rounded-3xl shadow-soft p-6">
          <div className="flex items-center gap-4">
            <Avatar name={user?.name} src={user?.avatarUrl} size="xl" />
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{user?.name}</h1>
              {user?.location && (
                <p className="text-gray-500 flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> {user.location}
                </p>
              )}
              {user?.bio && <p className="text-gray-600 mt-2">{user.bio}</p>}
            </div>
            {!isSelf && (
              <Button variant="outline" size="sm" onClick={addFriend}>
                <UserPlus className="w-4 h-4 mr-1" /> Add
              </Button>
            )}
          </div>
        </div>

        <section>
          <h2 className="text-xl font-bold mb-4">
            Reviews {reviews ? `(${reviews.length})` : ""}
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
