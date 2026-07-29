"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { PageLoader } from "@/components/ui/Spinner";
import type { BusinessPost, Business, User } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import RetroWindow from "@/components/ui/RetroWindow";

export default function BusinessFeedPage() {
  const { data: myBusinesses } = useSWR<Business[]>("/business/my-businesses", fetcher);
  const businessId = myBusinesses?.[0]?._id;

  const { data: posts, isLoading } = useSWR<BusinessPost[]>(
    businessId ? `/business-posts/business/${businessId}` : null,
    fetcher
  );

  if (isLoading) return <PageLoader />;

  const business = myBusinesses?.[0];

  return (
    <div className="min-h-screen bg-win-cream p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        <RetroWindow title="Business Feed">
        <div className="mb-4">
          <p className="text-sm font-retro text-win-dark">{business?.businessName || "Business"}</p>
        </div>

        {posts?.length ? (
          <div className="space-y-4">
            {posts.map((post) => {
              const author = typeof post.author === "object" ? (post.author as Partial<User>) : null;
              return (
                <div key={post._id} className="bg-surface border border-brand-200/70 rounded-2xl shadow-soft p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Avatar name={author?.name} src={author?.avatarUrl} size="sm" />
                    <span className="text-sm font-semibold text-stone-800">{author?.name || business?.businessName}</span>
                    <span className="text-xs text-stone-500 ml-auto">
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : ""}
                    </span>
                  </div>
                  {post.caption && <p className="text-stone-700 text-sm mb-2">{post.caption}</p>}
                  {post.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.imageUrl} alt="" className="w-full max-h-96 object-cover rounded-xl" />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-stone-500 text-sm">No posts yet.</p>
            <p className="text-stone-400 text-xs mt-2">Go to the Dashboard to create your first post.</p>
          </div>
        )}
        </RetroWindow>
      </div>
    </div>
  );
}
