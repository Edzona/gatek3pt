# Frontend Rebuild Plan: Finds v2

Migrate the existing React app to Next.js 14+ with Mapbox maps, vibrant design system, and PWA support for mobile compatibility while preserving all backend API contracts.

---

## Phase 1: Foundation & Tooling

### 1.1 Initialize Next.js Project
```bash
npx create-next-app@latest frontend-v2 --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd frontend-v2
```

### 1.2 Install Core Dependencies
```bash
npm install react@latest react-dom@latest
npm install next-pwa
npm install react-map-gl mapbox-gl @mapbox/mapbox-gl-geocoder
npm install @types/mapbox-gl
npm install axios
npm install lucide-react
npm install clsx tailwind-merge
npm install zustand
npm install framer-motion
npm install react-hot-toast
npm install date-fns
npm install swr
```

### 1.3 Configure PWA
Create `frontend-v2/public/manifest.json`:
```json
{
  "name": "Finds - Clothing Store Discovery",
  "short_name": "Finds",
  "description": "Discover, review, and rate clothing stores near you",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#6366f1",
  "icons": [
    {
      "src": "/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

Configure `frontend-v2/next.config.js`:
```javascript
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
});

const nextConfig = withPWA({
  images: {
    domains: ['res.cloudinary.com', 'maps.googleapis.com'],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:4000/api/:path*',
      },
    ];
  },
});

module.exports = nextConfig;
```

---

## Phase 2: Design System & Theming

### 2.1 Tailwind Configuration
Update `frontend-v2/tailwind.config.ts`:
```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Vibrant color palette
        brand: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1", // Primary
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
        },
        accent: {
          pink: "#ec4899",
          coral: "#f97316",
          teal: "#14b8a6",
          lime: "#84cc16",
        },
        surface: {
          light: "#fafafa",
          DEFAULT: "#f5f5f5",
          dark: "#e5e5e5",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-clash)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(0, 0, 0, 0.08)",
        lifted: "0 12px 40px -4px rgba(0, 0, 0, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
```

### 2.2 Global Styles
Update `frontend-v2/src/app/globals.css`:
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --foreground-rgb: 17, 17, 17;
  --background-rgb: 250, 250, 250;
}

@layer base {
  body {
    @apply bg-surface-light text-gray-900 antialiased;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
  }
}

@layer utilities {
  .text-balance {
    text-wrap: balance;
  }
  
  .gradient-text {
    @apply bg-gradient-to-r from-brand-500 to-accent-pink bg-clip-text text-transparent;
  }
  
  .card-shadow {
    @apply shadow-soft hover:shadow-lifted transition-shadow duration-300;
  }
}

/* Mapbox custom styles */
.mapboxgl-popup-content {
  @apply rounded-2xl p-0 overflow-hidden shadow-lifted;
}

.mapboxgl-popup-tip {
  @apply border-t-white;
}
```

---

## Phase 3: Core Components

### 3.1 Utility Functions
Create `frontend-v2/src/lib/utils.ts`:
```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPriceRange(level?: number, currency = "$"): string {
  if (!level || level === 0) return "Free";
  return currency.repeat(Math.min(level, 4));
}

export function getRatingColor(rating: number): string {
  if (rating >= 4.5) return "#10b981"; // emerald-500
  if (rating >= 4.0) return "#6366f1"; // brand-500
  if (rating >= 3.0) return "#f59e0b"; // amber-500
  return "#6b7280"; // gray-500
}
```

### 3.2 Button Component
Create `frontend-v2/src/components/ui/Button.tsx`:
```typescript
"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200",
          "focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          {
            "bg-brand-500 text-white hover:bg-brand-600 shadow-lg hover:shadow-xl":
              variant === "primary",
            "bg-white text-gray-900 border border-gray-200 hover:bg-gray-50":
              variant === "secondary",
            "border-2 border-brand-500 text-brand-600 hover:bg-brand-50":
              variant === "outline",
            "text-gray-600 hover:text-gray-900 hover:bg-gray-100":
              variant === "ghost",
            "px-3 py-1.5 text-sm": size === "sm",
            "px-5 py-2.5 text-base": size === "md",
            "px-8 py-4 text-lg": size === "lg",
          },
          className
        )}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
```

### 3.3 Card Component
Create `frontend-v2/src/components/ui/Card.tsx`:
```typescript
import { cn } from "@/lib/utils";
import { HTMLAttributes, forwardRef } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  isInteractive?: boolean;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, isInteractive, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "bg-white rounded-2xl p-6",
          "shadow-soft",
          isInteractive && "hover:shadow-lifted transition-shadow cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export default Card;
```

---

## Phase 4: Mapbox Integration

### 4.1 Mapbox Provider
Create `frontend-v2/src/components/map/MapProvider.tsx`:
```typescript
"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { createContext, useContext, ReactNode } from "react";

interface MapContextType {
  mapboxToken: string;
}

const MapContext = createContext<MapContextType | null>(null);

export function useMapbox() {
  const context = useContext(MapContext);
  if (!context) {
    throw new Error("useMapbox must be used within MapProvider");
  }
  return context;
}

interface MapProviderProps {
  children: ReactNode;
  token: string;
}

export default function MapProvider({ children, token }: MapProviderProps) {
  return (
    <MapContext.Provider value={{ mapboxToken: token }}>
      {children}
    </MapContext.Provider>
  );
}
```

### 4.2 Store Map Component
Create `frontend-v2/src/components/map/StoreMap.tsx`:
```typescript
"use client";

import { useState, useCallback, useMemo } from "react";
import Map, { Marker, Popup, NavigationControl, GeolocateControl } from "react-map-gl";
import { MapPin, Star } from "lucide-react";
import { cn, getRatingColor, formatPriceRange } from "@/lib/utils";

interface Store {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  category?: string;
  priceRange?: string;
  priceLevel?: number;
}

interface StoreMapProps {
  stores: Store[];
  initialCenter?: { lat: number; lng: number };
  onStoreSelect?: (store: Store) => void;
  className?: string;
}

export default function StoreMap({
  stores,
  initialCenter = { lat: 34.0522, lng: -118.2437 },
  onStoreSelect,
  className,
}: StoreMapProps) {
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [viewState, setViewState] = useState({
    latitude: initialCenter.lat,
    longitude: initialCenter.lng,
    zoom: 14,
  });

  const handleMarkerClick = useCallback((store: Store) => {
    setSelectedStore(store);
    onStoreSelect?.(store);
  }, [onStoreSelect]);

  const markers = useMemo(() => {
    return stores.map((store) => (
      <Marker
        key={store._id}
        latitude={store.latitude}
        longitude={store.longitude}
        anchor="center"
        onClick={(e) => {
          e.originalEvent.stopPropagation();
          handleMarkerClick(store);
        }}
      >
        <div
          className={cn(
            "relative flex items-center justify-center w-10 h-10 rounded-full shadow-lg cursor-pointer",
            "transition-transform hover:scale-110",
            store.rating && store.rating >= 4
              ? "bg-brand-500 text-white"
              : "bg-white text-gray-700"
          )}
        >
          <MapPin className="w-5 h-5" />
          {store.rating && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-xs font-bold flex items-center justify-center shadow-sm text-gray-900">
              {store.rating.toFixed(1)}
            </span>
          )}
        </div>
      </Marker>
    ));
  }, [stores, handleMarkerClick]);

  return (
    <div className={cn("relative w-full h-[60vh] rounded-3xl overflow-hidden", className)}>
      <Map
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        mapStyle="mapbox://styles/mapbox/light-v11"
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" />
        <GeolocateControl position="top-right" />
        {markers}
        
        {selectedStore && (
          <Popup
            latitude={selectedStore.latitude}
            longitude={selectedStore.longitude}
            anchor="bottom"
            onClose={() => setSelectedStore(null)}
            closeButton={true}
            closeOnClick={false}
            offset={20}
          >
            <div className="p-3 min-w-[240px]">
              <h3 className="font-bold text-lg text-gray-900 mb-1">
                {selectedStore.name}
              </h3>
              <p className="text-sm text-gray-500 mb-3">{selectedStore.address}</p>
              
              <div className="flex items-center gap-3 mb-3">
                {selectedStore.rating && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-semibold"
                    style={{
                      backgroundColor: `${getRatingColor(selectedStore.rating)}20`,
                      color: getRatingColor(selectedStore.rating),
                    }}
                  >
                    <Star className="w-3 h-3 fill-current" />
                    {selectedStore.rating.toFixed(1)}
                  </span>
                )}
                {selectedStore.category && (
                  <span className="px-2 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                    {selectedStore.category}
                  </span>
                )}
              </div>
              
              <p className="text-sm text-gray-600">
                {formatPriceRange(selectedStore.priceLevel)}
              </p>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
```

---

## Phase 5: State Management & API

### 5.1 Store Configuration
Create `frontend-v2/src/store/authStore.ts`:
```typescript
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface User {
  _id: string;
  email: string;
  username: string;
  avatar?: string;
  role?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) =>
        set({ user, token, isAuthenticated: true }),
      logout: () =>
        set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: "auth-storage",
    }
  )
);
```

### 5.2 API Client
Create `frontend-v2/src/lib/api.ts`:
```typescript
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
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

// API hooks with SWR
export const fetcher = (url: string) => api.get(url).then((res) => res.data);
```

---

## Phase 6: App Router Structure

### 6.1 Root Layout
Create `frontend-v2/src/app/layout.tsx`:
```typescript
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Finds - Discover Clothing Stores",
  description: "Discover, review, and rate clothing stores near you. Built for fashion enthusiasts.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Finds",
  },
};

export const viewport: Viewport = {
  themeColor: "#6366f1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans`}>
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
```

### 6.2 Route Structure
```
frontend-v2/src/app/
├── layout.tsx              # Root layout
├── page.tsx                # Landing / Hero page
├── globals.css             # Global styles
├── login/
│   └── page.tsx            # Login page
├── register/
│   └── page.tsx            # Register page
├── verify-email/
│   └── page.tsx            # Email verification
├── dashboard/
│   └── page.tsx            # User dashboard
├── discover/
│   └── page.tsx            # Store search + map
├── rankings/
│   └── page.tsx            # Store rankings
├── profile/
│   └── page.tsx            # User profile
├── users/
│   └── page.tsx            # Users list
├── users/[userId]/
│   └── page.tsx            # User detail
├── notifications/
│   └── page.tsx            # Notifications
├── admin/
│   └── page.tsx            # Admin panel
└── api/
    └── ...                 # API routes if needed
```

---

## Phase 7: Page Implementations

### 7.1 Discover Page with Map
Create `frontend-v2/src/app/discover/page.tsx`:
```typescript
"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import StoreMap from "@/components/map/StoreMap";
import { fetcher } from "@/lib/api";
import useSWR from "swr";
import { Search, SlidersHorizontal } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

interface Store {
  _id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating?: number;
  category?: string;
  priceLevel?: number;
  priceRange?: string;
}

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "Vintage", label: "Vintage", color: "#ec4899" },
  { value: "Streetwear", label: "Streetwear", color: "#6366f1" },
  { value: "Luxury", label: "Luxury", color: "#14b8a6" },
  { value: "Sneakers", label: "Sneakers", color: "#f97316" },
  { value: "Thrift", label: "Thrift", color: "#84cc16" },
  { value: "Outdoor", label: "Outdoor", color: "#22c55e" },
  { value: "Accessories", label: "Accessories", color: "#a855f7" },
];

export default function DiscoverPage() {
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const { data: stores, isLoading } = useSWR<Store[]>(
    `/stores?search=${debouncedSearch}&category=${selectedCategory}`,
    fetcher
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold gradient-text mb-2">
            Discover Stores
          </h1>
          <p className="text-gray-600">
            Find the best clothing stores near you
          </p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search stores..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <Button variant="secondary" className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </Button>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                selectedCategory === cat.value
                  ? "bg-brand-500 text-white shadow-lg"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
              style={
                cat.color && selectedCategory === cat.value
                  ? { backgroundColor: cat.color }
                  : undefined
              }
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Map */}
        {isLoading ? (
          <div className="h-[60vh] flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full" />
          </div>
        ) : (
          <StoreMap stores={stores || []} />
        )}

        {/* Store Grid */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores?.map((store) => (
            <Card key={store._id} isInteractive className="p-5">
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg text-gray-900">{store.name}</h3>
                {store.rating && (
                  <span className="flex items-center gap-1 bg-brand-50 text-brand-600 px-2 py-1 rounded-full text-sm font-semibold">
                    ★ {store.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mb-3">{store.address}</p>
              <div className="flex items-center gap-2">
                {store.category && (
                  <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs text-gray-700">
                    {store.category}
                  </span>
                )}
                {store.priceRange && (
                  <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs text-gray-700">
                    {store.priceRange}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
```

---

## Phase 8: Environment Configuration

### 8.1 Environment Variables
Create `frontend-v2/.env.local`:
```env
# API
NEXT_PUBLIC_API_URL=http://localhost:4000/api

# Mapbox
NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_public_token

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Phase 9: Migration Checklist

### API Contract Verification
Verify these backend endpoints are compatible:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login  
- `GET /api/auth/me` - Current user
- `GET /api/stores` - Store search
- `GET /api/stores/:id` - Store details
- `POST /api/reviews` - Create review
- `GET /api/reviews/:storeId` - Get store reviews
- `GET /api/rankings` - Store rankings
- `GET /api/users` - User list
- `GET /api/users/:id` - User profile
- `GET /api/notifications` - User notifications
- `PUT /api/users/:id` - Update user (admin)
- `DELETE /api/users/:id` - Delete user (admin)

### Testing Checklist
- [ ] Map loads with Mapbox token
- [ ] All existing routes work
- [ ] Authentication flows (login, register, verify)
- [ ] Store search and filtering
- [ ] Review submission with image upload
- [ ] Rankings page loads
- [ ] Profile editing
- [ ] Notifications display
- [ ] Admin panel access
- [ ] PWA installability
- [ ] Mobile responsiveness
- [ ] Dark mode toggle (if implementing)

---

## Phase 10: Cleanup

After successful migration:
1. Archive old `frontend/` directory
2. Rename `frontend-v2/` to `frontend/`
3. Update root `package.json` scripts
4. Update CI/CD if applicable
5. Document new architecture in README

---

## Design Tokens Summary

**Colors:**
- Primary: `#6366f1` (indigo)
- Accents: Pink `#ec4899`, Coral `#f97316`, Teal `#14b8a6`, Lime `#84cc16`
- Background: `#fafafa`
- Surface: `#ffffff`
- Text: `#111111` (primary), `#6b7280` (secondary)

**Typography:**
- Font: Inter (system fallback)
- Scale: 4xl (hero), 2xl (section), lg (card), base (body), sm (caption)

**Spacing:**
- Section padding: `py-8` (32px)
- Card padding: `p-6` (24px)
- Component gaps: `gap-4` to `gap-8`

**Border Radius:**
- Pills/Buttons: `rounded-full`
- Cards: `rounded-2xl` (16px)
- Map container: `rounded-3xl` (24px)

**Shadows:**
- Soft: `0 4px 20px -2px rgba(0, 0, 0, 0.08)`
- Lifted: `0 12px 40px -4px rgba(0, 0, 0, 0.12)`

---

## Recent Implementation Updates

The following changes have been applied to the existing `frontend/` codebase since this plan was written:

### Retro Windows 95 / 97 Theming

- Added a `win` color palette to `tailwind.config.ts` including `cream` (`#F1EDE5`), `gray` (`#c0c0c0`), `dark` (`#808080`), `darker` (`#404040`), `black`, `white`, `navy`, and `blue`, plus a retro font stack (`Tahoma`, `MS Sans Serif`).
- Added `.win95-*` utility classes to `frontend/src/app/globals.css` for raised/sunken borders and retro controls; normalized all dark border shades to `#808080`.
- Created `frontend/src/components/ui/RetroWindow.tsx` and `frontend/src/components/ui/RetroButton.tsx` for reusable retro chrome.
- Wrapped admin, business dashboard/feed, users, profile, and other pages in `RetroWindow` and replaced `bg-win-teal` with `bg-win-cream`.
- Fixed a Next.js hydration mismatch by moving the retro desktop background off the `<body>` tag and onto a wrapper `<div>` in `layout.tsx`.

### Tooling / Configuration

- Updated `frontend/next.config.js` to replace deprecated `images.domains` with `images.remotePatterns` and set `turbopack.root`.
- Added missing `lucide-react` dependency and cleared the `.next` cache.

### Discover Page & Map

- Redesigned `frontend/src/app/discover/page.tsx` into a two-column desk-space layout with the map on the left and search results on the right, including social action buttons (love, want-to-go, share).
- Added an in-map style selector to `frontend/src/components/map/StoreMap.tsx` allowing users to switch between Light, Dark, and Satellite Mapbox styles.
- Added region-aware marker bubble styling: Japan searches render red bubbles with white pins; USA searches render white bubbles with blue pins and red borders.
- Made Discover text search fire immediately without waiting for geolocation (using cached `userLocation` when available) and added toast error handling for backend failures.
