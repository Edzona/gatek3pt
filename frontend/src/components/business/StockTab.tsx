"use client";

import { useState } from "react";
import useSWR from "swr";
import toast from "react-hot-toast";
import { Plus, Trash2, Pencil, ImagePlus, X } from "lucide-react";
import api, { fetcher, apiError, uploadBusinessImage } from "@/lib/api";
import Button from "@/components/ui/Button";
import type { Product } from "@/lib/types";

const CATEGORIES = ["Vintage", "Streetwear", "Luxury", "Sneakers", "Thrift", "Accessories", "Other"];

interface FormState {
  name: string;
  description: string;
  price: string;
  category: string;
  sizes: string;
  quantity: string;
  imageUrl: string;
}

const emptyForm: FormState = {
  name: "",
  description: "",
  price: "",
  category: "Other",
  sizes: "",
  quantity: "0",
  imageUrl: "",
};

export default function StockTab({ businessId, canEdit }: { businessId: string; canEdit: boolean }) {
  const { data: products, mutate } = useSWR<Product[]>(`/products/business/${businessId}`, fetcher);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const startEdit = (p: Product) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      description: p.description || "",
      price: p.price?.toString() || "",
      category: p.category || "Other",
      sizes: (p.sizes || []).join(", "),
      quantity: p.quantity?.toString() || "0",
      imageUrl: p.imageUrl || "",
    });
    setShowForm(true);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadBusinessImage(businessId, file);
      setForm((f) => ({ ...f, imageUrl: url }));
    } catch (err) {
      toast.error(apiError(err, "Image upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name,
      description: form.description,
      price: form.price ? Number(form.price) : undefined,
      category: form.category,
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      quantity: form.quantity ? Number(form.quantity) : 0,
      imageUrl: form.imageUrl,
    };
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        toast.success("Stock item updated");
      } else {
        await api.post(`/products/business/${businessId}`, payload);
        toast.success("Stock item added");
      }
      setShowForm(false);
      mutate();
    } catch (err) {
      toast.error(apiError(err, "Could not save stock item"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this stock item?")) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success("Stock item deleted");
      mutate();
    } catch (err) {
      toast.error(apiError(err, "Could not delete"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-stone-950">Stock of Clothes</h3>
        {canEdit && !showForm && (
          <Button size="sm" onClick={startCreate}>
            <Plus className="w-4 h-4 mr-1" /> Add Item
          </Button>
        )}
      </div>

      {showForm && canEdit && (
        <div className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold">{editingId ? "Edit Item" : "New Item"}</h4>
            <button onClick={() => setShowForm(false)} aria-label="Close">
              <X className="w-4 h-4 text-stone-500" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
            <input
              placeholder="Price"
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              placeholder="Quantity"
              type="number"
              min={0}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
            <input
              placeholder="Sizes (comma separated, e.g. S, M, L)"
              value={form.sizes}
              onChange={(e) => setForm({ ...form, sizes: e.target.value })}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="px-3 py-2 rounded-xl border border-brand-200 bg-surface-light focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
            />
          </div>

          <div className="flex items-center gap-3">
            {form.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.imageUrl} alt="" className="w-16 h-16 rounded-xl object-cover" />
            )}
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-brand-300 text-sm font-semibold text-stone-600 cursor-pointer hover:bg-brand-100">
              <ImagePlus className="w-4 h-4" />
              {uploading ? "Uploading…" : "Upload photo"}
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" disabled={uploading} />
            </label>
          </div>

          <Button onClick={save} isLoading={saving} size="sm">
            {editingId ? "Save changes" : "Add item"}
          </Button>
        </div>
      )}

      {products?.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((p) => (
            <div key={p._id} className="bg-surface/90 border border-brand-200/70 rounded-2xl shadow-soft overflow-hidden">
              <div className="h-28 bg-brand-100">
                {p.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="p-3">
                <p className="font-bold text-sm text-stone-950 truncate">{p.name}</p>
                <p className="text-xs text-stone-500">
                  {p.price != null ? `$${p.price}` : "No price"} · Qty {p.quantity ?? 0}
                </p>
                {canEdit && (
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg hover:bg-brand-100" aria-label="Edit">
                      <Pencil className="w-3.5 h-3.5 text-stone-600" />
                    </button>
                    <button onClick={() => remove(p._id)} className="p-1.5 rounded-lg hover:bg-red-100" aria-label="Delete">
                      <Trash2 className="w-3.5 h-3.5 text-red-700" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-stone-500 text-sm py-6 text-center">No stock items yet.</p>
      )}
    </div>
  );
}
