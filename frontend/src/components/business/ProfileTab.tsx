"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { ImagePlus, Save } from "lucide-react";
import api, { apiError, uploadBusinessImage } from "@/lib/api";
import Button from "@/components/ui/Button";
import type { Business } from "@/lib/types";

export default function ProfileTab({ business, onUpdated }: { business: Business; onUpdated: (b: Business) => void }) {
  const [businessName, setBusinessName] = useState(business.businessName);
  const [description, setDescription] = useState(business.description || "");
  const [website, setWebsite] = useState(business.website || "");
  const [logoUrl, setLogoUrl] = useState(business.logoUrl || "");
  const [coverImageUrl, setCoverImageUrl] = useState(business.coverImageUrl || "");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<"logo" | "cover" | null>(null);

  const handleUpload = async (field: "logo" | "cover", e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const url = await uploadBusinessImage(business._id, file);
      if (field === "logo") setLogoUrl(url);
      else setCoverImageUrl(url);
    } catch (err) {
      toast.error(apiError(err, "Image upload failed"));
    } finally {
      setUploadingField(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put(`/business/${business._id}`, {
        businessName,
        description,
        website,
        logoUrl,
        coverImageUrl,
      });
      toast.success("Profile updated");
      onUpdated(data.business);
    } catch (err) {
      toast.error(apiError(err, "Could not save profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h3 className="text-lg font-bold text-stone-950">Customize Your Public Profile</h3>

      <div className="relative rounded-2xl overflow-hidden h-36 bg-brand-100">
        {coverImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
        <label className="absolute bottom-3 right-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-surface/90 text-xs font-semibold text-stone-800 cursor-pointer shadow-soft">
          <ImagePlus className="w-4 h-4" />
          {uploadingField === "cover" ? "Uploading…" : "Change background"}
          <input type="file" accept="image/*" onChange={(e) => handleUpload("cover", e)} className="hidden" />
        </label>
      </div>

      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-brand-100 overflow-hidden flex items-center justify-center shrink-0">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-black">{businessName?.[0]}</span>
          )}
        </div>
        <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-brand-300 text-sm font-semibold text-stone-600 cursor-pointer hover:bg-brand-100">
          <ImagePlus className="w-4 h-4" />
          {uploadingField === "logo" ? "Uploading…" : "Change logo"}
          <input type="file" accept="image/*" onChange={(e) => handleUpload("logo", e)} className="hidden" />
        </label>
      </div>

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1">Business Name</label>
        <input
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={500}
          className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-stone-700 mb-1">Website</label>
        <input
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="https://"
          className="w-full px-4 py-3 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
        />
      </div>

      <Button onClick={save} isLoading={saving}>
        <Save className="w-4 h-4 mr-2" /> Save changes
      </Button>
    </div>
  );
}
