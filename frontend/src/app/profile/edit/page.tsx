"use client";

import { useState, useEffect, useRef } from "react";
import useSWR from "swr";
import { Camera, Save, Image as ImageIcon, Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuthStore } from "@/store/authStore";
import Avatar from "@/components/ui/Avatar";
import RetroWindow from "@/components/ui/RetroWindow";
import RetroButton from "@/components/ui/RetroButton";
import { PageLoader } from "@/components/ui/Spinner";
import type { User } from "@/lib/types";

export default function EditProfilePage() {
  const { ready } = useRequireAuth();
  const setUser = useAuthStore((s) => s.setUser);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: me, mutate } = useSWR<User>(ready ? "/users/me" : null, fetcher);

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [backgroundType, setBackgroundType] = useState<"default" | "color" | "image">("default");
  const [backgroundColor, setBackgroundColor] = useState("");
  const [backgroundImage, setBackgroundImage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (me) {
      setName(me.name || "");
      setBio(me.bio || "");
      setLocation(me.location || "");
      setBackgroundColor(me.backgroundColor || "");
      setBackgroundImage(me.backgroundImage || "");
      if (me.backgroundImage) setBackgroundType("image");
      else if (me.backgroundColor) setBackgroundType("color");
      else setBackgroundType("default");
    }
  }, [me]);

  if (!ready) return <PageLoader />;

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put("/users/me", {
        name,
        bio,
        location,
        backgroundColor: backgroundType === "color" ? backgroundColor : "",
        backgroundImage: backgroundType === "image" ? backgroundImage : "",
      });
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

  const bgStyle =
    backgroundType === "image" && backgroundImage
      ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }
      : backgroundType === "color" && backgroundColor
      ? { backgroundColor }
      : {};

  return (
    <div className={cn("min-h-screen p-4 sm:p-6 lg:p-8", Object.keys(bgStyle).length === 0 && "bg-win-cream")} style={bgStyle}>
      <div className="max-w-2xl mx-auto">
        <RetroWindow title="Edit Profile">
        <div className="bg-white rounded-3xl shadow-soft p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <Avatar name={me?.name} src={me?.avatarUrl} size="xl" />
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 win95-icon-btn"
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
              <h1 className="text-2xl font-bold font-retro">{me?.name}</h1>
              <p className="text-gray-500">{me?.email}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="win95-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                maxLength={280}
                className="win95-textarea"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="win95-input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Profile background</label>
              <select
                value={backgroundType}
                onChange={(e) => setBackgroundType(e.target.value as "default" | "color" | "image")}
                className="win95-input"
              >
                <option value="default">Default</option>
                <option value="color">Color</option>
                <option value="image">Image URL</option>
              </select>
            </div>

            {backgroundType === "color" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <Palette className="w-4 h-4" /> Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={backgroundColor || "#e5e7eb"}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="h-10 w-12 border-0 p-0 cursor-pointer"
                  />
                  <input
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    placeholder="#e5e7eb"
                    className="win95-input flex-1"
                  />
                </div>
              </div>
            )}

            {backgroundType === "image" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                  <ImageIcon className="w-4 h-4" /> Image URL
                </label>
                <input
                  value={backgroundImage}
                  onChange={(e) => setBackgroundImage(e.target.value)}
                  placeholder="https://example.com/bg.jpg"
                  className="win95-input"
                />
              </div>
            )}

            <RetroButton onClick={save} isLoading={saving} className="flex items-center gap-2">
              <Save className="w-4 h-4" /> Save changes
            </RetroButton>
          </div>
        </div>
        </RetroWindow>
      </div>
    </div>
  );
}
