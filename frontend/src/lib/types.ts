export interface User {
  _id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  coverUrl?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  friends?: string[];
  role?: "user" | "admin";
  userType?: "individual" | "business";
  isEmailVerified?: boolean;
  businesses?: Business[] | string[];
  createdAt?: string;
}

export type BusinessRole = "owner" | "admin" | "manager" | "stock_clerk";

export interface BusinessStaffEntry {
  user: Pick<User, "_id" | "name" | "email" | "avatarUrl"> | string;
  role: "manager" | "stock_clerk";
}

export interface BusinessMember {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export interface Business {
  _id: string;
  businessName: string;
  businessEmail: string;
  businessPhone?: string;
  businessType: "Vintage" | "Streetwear" | "Luxury" | "Sneakers" | "Thrift" | "Accessories" | "Other";
  owner: BusinessMember | Pick<User, "_id" | "name" | "email"> | string;
  admins?: Array<string | BusinessMember>;
  staff?: BusinessStaffEntry[];
  /** Present only on responses from /business/my-businesses — the caller's role on this business. */
  myRole?: BusinessRole;
  description?: string;
  website?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  address?: string;
  city?: string;
  prefecture?: string;
  zipCode?: string;
  country?: string;
  isVerified: boolean;
  isActive?: boolean;
  store?: Store | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  _id: string;
  business: string;
  name: string;
  description?: string;
  price?: number;
  category?: "Vintage" | "Streetwear" | "Luxury" | "Sneakers" | "Thrift" | "Accessories" | "Other";
  sizes?: string[];
  quantity?: number;
  imageUrl?: string;
  isAvailable?: boolean;
  createdBy?: string;
  createdAt?: string;
}

export interface BusinessPost {
  _id: string;
  business: string;
  author: Pick<User, "_id" | "name" | "avatarUrl"> | string;
  caption?: string;
  imageUrl?: string;
  product?: Pick<Product, "_id" | "name" | "imageUrl" | "price"> | string;
  likes?: string[];
  createdAt?: string;
}

export interface Store {
  _id: string;
  name: string;
  address?: string;
  rating?: number;
  category?: string;
  latitude: number;
  longitude: number;
  priceRange?: string;
  tags?: string[];
}

export interface ReviewComment {
  _id?: string;
  user: Pick<User, "_id" | "name" | "avatarUrl"> | string;
  text: string;
  createdAt?: string;
}

export interface Review {
  _id: string;
  storeId: Store | string;
  userId: Pick<User, "_id" | "name" | "email" | "avatarUrl" | "location"> | string;
  rating: number;
  comment?: string;
  category?: string;
  favoriteItem?: string;
  priceRange?: string;
  images?: string[];
  likes?: string[];
  comments?: ReviewComment[];
  createdAt?: string;
}

export interface UserStoreRanking {
  _id: string;
  userId: string;
  storeId: Store;
  score: number;
  comparisonsCount?: number;
  lastDelta?: number;
}

export interface FriendRelationships {
  friends: string[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

export interface FriendRequest {
  _id: string;
  fromUser: Pick<User, "_id" | "name" | "email" | "avatarUrl" | "location"> | string;
  toUser: Pick<User, "_id" | "name" | "email" | "avatarUrl" | "location"> | string;
  status: "pending" | "accepted" | "declined";
}

export interface FriendSuggestion extends Pick<User, "_id" | "name" | "email" | "avatarUrl" | "location"> {
  mutualCount: number;
  sharedLocation: boolean;
}

export interface LeaderboardEntry {
  _id: string;
  name: string;
  address?: string;
  category?: string;
  priceRange?: string;
  avgRating?: number;
  reviewCount?: number;
}
