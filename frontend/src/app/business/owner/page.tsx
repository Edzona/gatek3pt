"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BriefcaseBusiness, CheckCircle2, Mail, MapPin, Phone, Save, Store, UserPlus2, UserRound, UserX2, XCircle } from "lucide-react";
import useSWR from "swr";
import { apiError, fetcher } from "@/lib/api";
import { addBusinessAdmin, removeBusinessAdmin, updateBusinessProfile } from "@/lib/businessApi";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/authStore";
import type { Business, BusinessMember, User } from "@/lib/types";
import Button from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";
import toast from "react-hot-toast";

interface BusinessMeResponse {
  user: User;
}

const formatBusinessAddress = (business: Business) => {
  const parts = [business.address, business.city, business.prefecture, business.zipCode, business.country].filter(Boolean);
  return parts.join(", ");
};

const getOwnerLabel = (owner: Business["owner"]) => {
  if (!owner) return "-";
  if (typeof owner === "string") return owner;
  return `${owner.name} (${owner.email})`;
};

const getAdminMembers = (admins: Business["admins"]) => {
  if (!admins) return [] as BusinessMember[];
  return admins.filter((entry): entry is BusinessMember => typeof entry !== "string");
};

export default function BusinessOwnerPage() {
  const { ready } = useRequireAuth("/login?type=business");
  const authUser = useAuthStore((s) => s.user);

  const { data, error, isLoading, mutate } = useSWR<BusinessMeResponse>(ready ? "/business/me" : null, fetcher);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [adminEmails, setAdminEmails] = useState<Record<string, string>>({});

  const activeUser = data?.user || authUser;

  const businesses = useMemo(() => {
    if (!activeUser?.businesses) return [] as Business[];
    return activeUser.businesses.filter((entry): entry is Business => typeof entry !== "string");
  }, [activeUser]);

  if (!ready || isLoading) return <PageLoader />;

  if (error) {
    return (
      <main className="min-h-screen bg-surface-light px-4 py-12">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-soft border border-brand-200/70 p-8 text-center">
          <h1 className="text-2xl font-black tracking-[-0.02em] mb-3">Business account</h1>
          <p className="text-stone-600 mb-6">{apiError(error, "Could not load your business account.")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/login?type=business">
              <Button>Back to business login</Button>
            </Link>
            <Link href="/profile">
              <Button variant="secondary">Go to profile</Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!activeUser || activeUser.userType !== "business") {
    return (
      <main className="min-h-screen bg-surface-light px-4 py-12">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-soft border border-brand-200/70 p-8 text-center">
          <h1 className="text-2xl font-black tracking-[-0.02em] mb-3">Owner access only</h1>
          <p className="text-stone-600 mb-6">This page is available only for business owner accounts.</p>
          <Link href="/login?type=business">
            <Button>Sign in as business</Button>
          </Link>
        </div>
      </main>
    );
  }

  const saveProfile = async (businessId: string, formData: FormData) => {
    const key = `save-${businessId}`;
    setBusyKey(key);
    try {
      const payload = {
        businessName: String(formData.get("businessName") || "").trim(),
        businessEmail: String(formData.get("businessEmail") || "").trim(),
        businessPhone: String(formData.get("businessPhone") || "").trim(),
        businessType: String(formData.get("businessType") || "").trim(),
        description: String(formData.get("description") || "").trim(),
        website: String(formData.get("website") || "").trim(),
        logoUrl: String(formData.get("logoUrl") || "").trim(),
        coverImageUrl: String(formData.get("coverImageUrl") || "").trim(),
        address: String(formData.get("address") || "").trim(),
        city: String(formData.get("city") || "").trim(),
        prefecture: String(formData.get("prefecture") || "").trim(),
        zipCode: String(formData.get("zipCode") || "").trim(),
        country: String(formData.get("country") || "").trim(),
      };

      await updateBusinessProfile(businessId, payload);
      await mutate();
      toast.success("Business profile updated");
    } catch (err) {
      toast.error(apiError(err, "Could not update business profile"));
    } finally {
      setBusyKey(null);
    }
  };

  const addAdmin = async (businessId: string) => {
    const email = (adminEmails[businessId] || "").trim();
    if (!email) return;

    const key = `add-admin-${businessId}`;
    setBusyKey(key);
    try {
      await addBusinessAdmin(businessId, email);
      await mutate();
      setAdminEmails((prev) => ({ ...prev, [businessId]: "" }));
      toast.success("Admin added");
    } catch (err) {
      toast.error(apiError(err, "Could not add admin"));
    } finally {
      setBusyKey(null);
    }
  };

  const removeAdmin = async (businessId: string, adminUserId: string) => {
    const key = `remove-admin-${businessId}-${adminUserId}`;
    setBusyKey(key);
    try {
      await removeBusinessAdmin(businessId, adminUserId);
      await mutate();
      toast.success("Admin removed");
    } catch (err) {
      toast.error(apiError(err, "Could not remove admin"));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <main className="min-h-screen bg-surface-light px-4 py-8 sm:py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <section className="bg-white rounded-3xl shadow-soft border border-brand-200/70 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
            <div>
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-stone-500 font-semibold">
                <BriefcaseBusiness className="w-4 h-4" />
                Business owner panel
              </p>
              <h1 className="text-3xl font-black tracking-[-0.03em] text-stone-950 mt-2">Welcome, {activeUser.name}</h1>
              <p className="text-stone-600 mt-2">Manage your business presence and verification status.</p>
            </div>

            <div className="rounded-2xl border border-brand-200 bg-brand-100/50 p-4 min-w-[220px]">
              <p className="text-xs uppercase tracking-[0.12em] text-stone-600 font-semibold mb-2">Owner account</p>
              <p className="text-stone-900 font-bold break-all">{activeUser.email}</p>
              <p className="text-sm text-stone-600 mt-1 inline-flex items-center gap-1.5">
                <UserRound className="w-4 h-4" />
                {activeUser.isEmailVerified ? "Email verified" : "Email not verified"}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="bg-white rounded-2xl border border-brand-200/70 p-5 shadow-soft">
            <p className="text-sm text-stone-500">Businesses linked</p>
            <p className="mt-1 text-3xl font-black tracking-[-0.03em] text-stone-950">{businesses.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-brand-200/70 p-5 shadow-soft">
            <p className="text-sm text-stone-500">Verified businesses</p>
            <p className="mt-1 text-3xl font-black tracking-[-0.03em] text-stone-950">
              {businesses.filter((b) => Boolean(b.isVerified)).length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-brand-200/70 p-5 shadow-soft">
            <p className="text-sm text-stone-500">Active businesses</p>
            <p className="mt-1 text-3xl font-black tracking-[-0.03em] text-stone-950">
              {businesses.filter((b) => b.isActive !== false).length}
            </p>
          </div>
        </section>

        <section className="bg-white rounded-3xl shadow-soft border border-brand-200/70 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="text-xl font-black tracking-[-0.02em]">Your businesses</h2>
            <Link href="/business/register">
              <Button variant="secondary" size="sm">Add another business</Button>
            </Link>
          </div>

          {businesses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-brand-300 p-8 text-center">
              <Store className="w-9 h-9 mx-auto text-stone-400 mb-3" />
              <p className="font-semibold text-stone-900">No business profiles found</p>
              <p className="text-stone-600 mt-1 mb-4">Create your first business profile to get listed.</p>
              <Link href="/business/register">
                <Button>Register a business</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {businesses.map((business) => (
                <article key={business._id} className="rounded-2xl border border-brand-200/70 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-black tracking-[-0.01em] text-stone-950">{business.businessName}</h3>
                      <p className="text-sm text-stone-500 mt-1">{business.businessType || "Uncategorized"}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                          business.isVerified
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {business.isVerified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {business.isVerified ? "Verified" : "Pending verification"}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                          business.isActive !== false
                            ? "bg-brand-100 text-brand-900"
                            : "bg-stone-200 text-stone-700"
                        }`}
                      >
                        {business.isActive !== false ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 mt-4 text-sm">
                    <p className="inline-flex items-start gap-2 text-stone-700">
                      <Mail className="w-4 h-4 mt-0.5 text-stone-500" />
                      <span>{business.businessEmail}</span>
                    </p>
                    <p className="inline-flex items-start gap-2 text-stone-700">
                      <Phone className="w-4 h-4 mt-0.5 text-stone-500" />
                      <span>{business.businessPhone || "No phone number"}</span>
                    </p>
                    <p className="inline-flex items-start gap-2 text-stone-700 sm:col-span-2">
                      <MapPin className="w-4 h-4 mt-0.5 text-stone-500" />
                      <span>{formatBusinessAddress(business) || "No address added"}</span>
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-brand-200/70 space-y-4">
                    <h4 className="text-sm font-black uppercase tracking-[0.08em] text-stone-600">Profile settings</h4>

                    <form
                      className="space-y-3"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        await saveProfile(business._id, new FormData(event.currentTarget));
                      }}
                    >
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          name="businessName"
                          defaultValue={business.businessName || ""}
                          placeholder="Business name"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="businessType"
                          defaultValue={business.businessType || ""}
                          placeholder="Category"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="businessEmail"
                          type="email"
                          defaultValue={business.businessEmail || ""}
                          placeholder="Business email"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="businessPhone"
                          defaultValue={business.businessPhone || ""}
                          placeholder="Business phone"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="website"
                          defaultValue={business.website || ""}
                          placeholder="Website URL"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
                        />
                        <input
                          name="logoUrl"
                          defaultValue={business.logoUrl || ""}
                          placeholder="Logo image URL"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
                        />
                        <input
                          name="coverImageUrl"
                          defaultValue={business.coverImageUrl || ""}
                          placeholder="Cover image URL"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
                        />
                        <textarea
                          name="description"
                          defaultValue={business.description || ""}
                          placeholder="Business description"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
                          rows={3}
                        />
                        <input
                          name="address"
                          defaultValue={business.address || ""}
                          placeholder="Address"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700 sm:col-span-2"
                        />
                        <input
                          name="city"
                          defaultValue={business.city || ""}
                          placeholder="City"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="prefecture"
                          defaultValue={business.prefecture || ""}
                          placeholder="Prefecture / State"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="zipCode"
                          defaultValue={business.zipCode || ""}
                          placeholder="ZIP code"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                        <input
                          name="country"
                          defaultValue={business.country || ""}
                          placeholder="Country"
                          className="w-full px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                        />
                      </div>

                      <Button
                        type="submit"
                        isLoading={busyKey === `save-${business._id}`}
                        className="inline-flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        Save business profile
                      </Button>
                    </form>
                  </div>

                  <div className="mt-6 pt-5 border-t border-brand-200/70 space-y-4">
                    <h4 className="text-sm font-black uppercase tracking-[0.08em] text-stone-600">Team and permissions</h4>
                    <p className="text-sm text-stone-600">Only owners can add or remove business admins.</p>
                    <p className="text-xs text-stone-500">Owner: {getOwnerLabel(business.owner)}</p>

                    <div className="space-y-2">
                      {getAdminMembers(business.admins).length === 0 ? (
                        <p className="text-sm text-stone-500">No admins assigned yet.</p>
                      ) : (
                        getAdminMembers(business.admins).map((admin) => (
                          <div
                            key={admin._id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-brand-200/70 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-stone-900 truncate">{admin.name}</p>
                              <p className="text-xs text-stone-500 truncate">{admin.email}</p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              isLoading={busyKey === `remove-admin-${business._id}-${admin._id}`}
                              className="inline-flex items-center gap-1"
                              onClick={() => removeAdmin(business._id, admin._id)}
                            >
                              <UserX2 className="w-4 h-4" />
                              Remove
                            </Button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="email"
                        value={adminEmails[business._id] || ""}
                        onChange={(event) =>
                          setAdminEmails((prev) => ({
                            ...prev,
                            [business._id]: event.target.value,
                          }))
                        }
                        placeholder="Add admin by user email"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-brand-200 bg-surface-light text-stone-950 focus:outline-none focus:ring-2 focus:ring-brand-700"
                      />
                      <Button
                        type="button"
                        isLoading={busyKey === `add-admin-${business._id}`}
                        onClick={() => addAdmin(business._id)}
                        className="inline-flex items-center gap-2"
                      >
                        <UserPlus2 className="w-4 h-4" />
                        Add admin
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
