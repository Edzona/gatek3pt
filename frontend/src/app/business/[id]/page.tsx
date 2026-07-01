"use client";

import { useParams } from "next/navigation";
import useSWR from "swr";
import { Globe, MapPin } from "lucide-react";
import { fetcher } from "@/lib/api";
import { PageLoader } from "@/components/ui/Spinner";
import type { Business, Product, BusinessPost, Store, User } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";

export default function PublicBusinessProfilePage() {
  const { id } = useParams<{ id: string }>();

  const { data: business, isLoading } = useSWR<Business>(id ? `/business/${id}` : null, fetcher);
  const { data: products } = useSWR<Product[]>(id ? `/products/business/${id}` : null, fetcher);
  const { data: posts } = useSWR<BusinessPost[]>(id ? `/business-posts/business/${id}` : null, fetcher);

  if (isLoading || !business) return <PageLoader />;

  const store = typeof business.store === "object" ? (business.store as Store) : null;

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="relative h-56 sm:h-72 bg-brand-100">
        {business.coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={business.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-light via-transparent to-transparent" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-14 relative">
        <div className="flex items-end gap-4 mb-6">
          <div className="w-24 h-24 rounded-3xl bg-surface shadow-lifted overflow-hidden flex items-center justify-center border-4 border-surface-light">
            {business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl font-black">{business.businessName?.[0]}</span>
            )}
          </div>
          <div className="pb-2">
            <h1 className="text-2xl sm:text-3xl font-black text-stone-950 tracking-[-0.03em]">
              {business.businessName}
            </h1>
            <p className="text-sm text-stone-500 font-semibold">{business.businessType}</p>
          </div>
        </div>

        {business.description && <p className="text-stone-700 mb-4 max-w-2xl">{business.description}</p>}

        <div className="flex flex-wrap gap-4 mb-8 text-sm text-stone-600">
          {store && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" /> {store.name} — {store.address}
            </span>
          )}
          {business.website && (
            <a
              href={business.website}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 font-semibold text-stone-950 hover:underline"
            >
              <Globe className="w-4 h-4" /> Website
            </a>
          )}
        </div>

        <section className="mb-10">
          <h2 className="text-lg font-bold text-stone-950 mb-4">Stock</h2>
          {products?.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {products
                .filter((p) => p.isAvailable !== false)
                .map((p) => (
                  <div key={p._id} className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft overflow-hidden">
                    <div className="h-32 bg-brand-100">
                      {p.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-bold text-sm text-stone-950 truncate">{p.name}</p>
                      <p className="text-xs text-stone-500">{p.price != null ? `$${p.price}` : ""}</p>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-stone-500 text-sm">No stock listed yet.</p>
          )}
        </section>

        <section className="mb-10">
          <h2 className="text-lg font-bold text-stone-950 mb-4">Posts</h2>
          {posts?.length ? (
            <div className="space-y-4">
              {posts.map((post) => {
                const author = typeof post.author === "object" ? (post.author as Partial<User>) : null;
                return (
                  <div key={post._id} className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar name={author?.name} src={author?.avatarUrl} size="sm" />
                      <span className="text-sm font-semibold text-stone-800">{author?.name || business.businessName}</span>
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
            <p className="text-stone-500 text-sm">No posts yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
