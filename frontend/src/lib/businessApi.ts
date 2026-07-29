import api from "@/lib/api";
import type { Business } from "@/lib/types";

export interface BusinessRegisterPayload {
  email: string;
  password: string;
  name: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessType: string;
  address: string;
  city: string;
}

export interface BusinessLoginPayload {
  email: string;
  password: string;
}

export interface BusinessMeResponse {
  user: {
    _id: string;
    email: string;
    name: string;
    userType?: "individual" | "business";
    isEmailVerified?: boolean;
    businesses?: Business[];
  };
}

export interface BusinessProfileUpdatePayload {
  businessName?: string;
  businessEmail?: string;
  businessPhone?: string;
  businessType?: string;
  description?: string;
  website?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  address?: string;
  city?: string;
  prefecture?: string;
  zipCode?: string;
  country?: string;
  isActive?: boolean;
}

export const registerBusiness = (payload: BusinessRegisterPayload) =>
  api.post("/business/register", payload);

export const loginBusiness = (payload: BusinessLoginPayload) =>
  api.post("/business/login", payload);

export const verifyBusiness = (token: string) =>
  api.post(`/business/verify-business/${token}`);

export const getBusinessAccount = () => api.get("/business/me");

export const updateBusinessProfile = (businessId: string, payload: BusinessProfileUpdatePayload) =>
  api.put(`/business/${businessId}/profile`, payload);

export const addBusinessAdmin = (businessId: string, email: string) =>
  api.post(`/business/${businessId}/admins`, { email });

export const removeBusinessAdmin = (businessId: string, adminUserId: string) =>
  api.delete(`/business/${businessId}/admins/${adminUserId}`);
