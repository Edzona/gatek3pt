"use client";

import { useState } from "react";
import useSWR from "swr";
import toast from "react-hot-toast";
import { ImagePlus, Trash2 } from "lucide-react";
import api, { fetcher, apiError, uploadBusinessImage } from "@/lib/api";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import type { BusinessPost, User } from "@/lib/types";

export default function PostsTab({ businessId, canPost }: { businessId: string; canPost: boolean }) {
  const { data: posts, mutate } = useSWR<BusinessPost[]>(`/business-posts/business/${businessId}`, fetcher);
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadBusinessImage(businessId, file);
      setImageUrl(url);
    } catch (err) {
      toast.error(apiError(err, "Image upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!caption.trim() && !imageUrl) {
      toast.error("Add a caption or photo");
      return;
    }
    setPosting(true);
    try {
      await api.post(`/business-posts/business/${businessId}`, { caption, imageUrl });
      setCaption("");
      setImageUrl("");
      toast.success("Posted!");
      mutate();
    } catch (err) {
      toast.error(apiError(err, "Could not post"));
    } finally {
      setPosting(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    try {
      await api.delete(`/business-posts/${id}`);
      toast.success("Post deleted");
      mutate();
    } catch (err) {
      toast.error(apiError(err, "Could not delete"));
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold text-stone-950">Posts</h3>

      {canPost && (
        <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-5 space-y-3">
          <textarea
            placeholder="Share a new arrival, drop, or update…"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={3}
            maxLength={500}
            className="w-full px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
          />
          <div className="flex items-center gap-3">
            {imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="w-16 h-16 rounded-xl object-cover" />
            )}
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-brand-300 text-sm font-semibold text-stone-600 cursor-pointer hover:bg-brand-100">
              <ImagePlus className="w-4 h-4" />
              {uploading ? "Uploading…" : "Add photo"}
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" disabled={uploading} />
            </label>
            <Button onClick={submit} isLoading={posting} size="sm" className="ml-auto">
              Post
            </Button>
          </div>
        </div>
      )}

      {posts?.length ? (
        <div className="space-y-4">
          {posts.map((post) => {
            const author = typeof post.author === "object" ? (post.author as Partial<User>) : null;
            return (
              <div key={post._id} className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Avatar name={author?.name} src={author?.avatarUrl} size="sm" />
                    <span className="text-sm font-semibold text-stone-800">{author?.name || "Staff"}</span>
                  </div>
                  {canPost && (
                    <button onClick={() => remove(post._id)} aria-label="Delete post">
                      <Trash2 className="w-4 h-4 text-red-700" />
                    </button>
                  )}
                </div>
                {post.caption && <p className="text-stone-700 text-sm mb-2">{post.caption}</p>}
                {post.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.imageUrl} alt="" className="w-full max-h-80 object-cover rounded-xl" />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-stone-500 text-sm py-6 text-center">No posts yet.</p>
      )}
    </div>
  );
}
