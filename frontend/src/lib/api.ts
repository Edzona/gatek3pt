import axios from "axios";
import { useAuthStore } from "@/store/authStore";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      useAuthStore.getState().logout();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// SWR fetcher (JSON GET via the authed axios instance)
export const fetcher = <T = unknown>(url: string) =>
  api.get<T>(url).then((res) => res.data);

// Upload an image file to Cloudinary via a business's upload endpoint.
// Shared by logo/cover/product/post image pickers in the business dashboard.
export async function uploadBusinessImage(businessId: string, file: File): Promise<string> {
  const form = new FormData();
  form.append("image", file);
  const { data } = await api.post<{ url: string }>(
    `/business/${businessId}/upload-image`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data.url;
}

// Extract a human-friendly message from an axios error
export function apiError(err: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || err.message || fallback;
  }
  return fallback;
}
