export interface User {
  _id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  coverUrl?: string;
  friends?: string[];
  role?: "user" | "admin";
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
