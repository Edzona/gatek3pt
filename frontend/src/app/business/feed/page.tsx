"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { PageLoader } from "@/components/ui/Spinner";
import type { BusinessPost, Business, User } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";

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
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-black text-stone-950 mb-6">
          {business?.businessName || "Business"} Feed
        </h1>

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
      </div>
    </div>
  );
}
