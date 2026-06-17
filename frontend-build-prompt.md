# Build-Ready Prompt: gatek3pt Frontend (Next.js)

Build a Next.js 14 (App Router, TypeScript) PWA frontend named **gatek3pt** in `frontend/`, talking to the existing Express/MongoDB backend on `http://localhost:4000`. The backend is fixed — match its real contracts exactly. Do **not** invent endpoints.

## Stack
Next.js 14 App Router + TS, Tailwind, Zustand (persist) for auth, SWR + axios for data, Mapbox (`react-map-gl` + `mapbox-gl`) for maps, `lucide-react`, `clsx`+`tailwind-merge`, `framer-motion`, `react-hot-toast`, `date-fns`, `next-pwa`.

## Environment
- `NEXT_PUBLIC_API_URL=http://localhost:4000/api`
- `NEXT_PUBLIC_MAPBOX_TOKEN=<mapbox public token>`
- `next.config.js` proxies `/api/:path*` → `http://localhost:4000/api/:path*`; `images.domains` includes `res.cloudinary.com`.

## Real backend contracts (authoritative)

### Auth (`/api/auth`) — public
- `POST /register` body `{ email, password, name }`. Non-admins get `{ message, emailSent, userId }` (NO token; must verify email). Admins (email allowlist) get `{ message, token, user, isAdmin:true }`.
- `POST /login` body `{ email, password }` → `{ token, user, isAdmin }`. On unverified non-admin: 400 `{ emailVerificationRequired:true, ... }`.
- `GET /verify-email/:token` → `{ message, token, user, isAdmin }`.
- `POST /resend-verification` body `{ email }` → 200 or 429 `{ rateLimited, timeLeft }`.

### Users (`/api/users`) — bearer token required
- `GET /me`, `PUT /me` `{ name, bio, location }`, `PUT /me/avatar` (multipart `avatar`).
- `GET /me/reviews`, `GET /` (all users), `GET /:userId`, `GET /:userId/reviews`.
- Admin: `PUT /:userId` `{ name,bio,location,role,avatarUrl,coverUrl }`, `DELETE /:userId`.
- User shape: `{ _id, email, name, avatarUrl, bio, location, coverUrl, friends[], role, createdAt }`.

### Stores via Google Places (`/api/maps`)
- `GET /nearby?lat=&lng=` and `GET /search?q=` → `Store[]`.
- Store: `{ _id, name, address, rating, category, latitude, longitude, priceRange, tags[] }`. `priceRange` is a STRING enum (`Free, $, $$, $$$, $$$$, ¥, ¥¥, ¥¥¥, ¥¥¥¥, Unknown`). **No `priceLevel`.** Category/price filtering is client-side.

### Reviews (`/api/reviews`)
- `POST /` (bearer, multipart) fields `{ storeId, rating, comment, category, favoriteItem, priceRange }` + `images` (≤5).
- `GET /:storeId` (public), `PUT /:reviewId` (multipart, supports `removeImages` JSON array), `DELETE /:reviewId`.
- `POST /:reviewId/like`, `POST /:reviewId/comments` `{ text }`.
- Admin: `GET /` (all reviews).

### Rankings (Elo) (`/api/rankings`)
- `GET /` public leaderboard.
- `GET /list` (bearer) my ranked stores; `GET /queue?storeId=&limit=&category=&priceLevel=&tags=` comparison candidates.
- `POST /comparisons` `{ winnerStoreId, loserStoreId, weight?, context? }`.
- `POST /reorder` `{ orderedStoreIds[] }`; `POST /reset`; admin `DELETE /user/:userId`.

### Friends (`/api/friends`, bearer)
- `GET /`, `GET /relationships`, `GET /suggestions`, `POST /request` `{ toUserId }`, `POST /request/:id/respond` `{ action:"accept"|"decline" }`, `DELETE /request/:id`.

### Feed (`/api/feed`, bearer)
- `GET /?scope=friends|all` → recent reviews populated with user/store/comments.

## Routes (App Router)
```
/  /login  /register  /verify-email/[token]
/discover           map + search (/api/maps), client-side category/price filters
/store/[id]         store detail + reviews + add-to-ranking
/rankings           my Elo list, comparison queue, public leaderboard
/feed               social feed
/friends            friends, requests, suggestions
/profile  /users  /users/[userId]
/admin              users + reviews moderation
```
(No notifications — backend has none.)

## Rules
- Auth token in Zustand `persist` (`auth-storage`); axios request interceptor adds `Authorization: Bearer`; 401 → logout + redirect `/login`.
- All authed reads go through the shared `api`/SWR fetcher.
- Reviews & avatar use `FormData` (multipart), everything else JSON.
- Design tokens: brand indigo `#6366f1`, accents pink/coral/teal/lime, surface `#fafafa`, rounded-2xl cards, soft/lifted shadows, Inter font, gradient hero text. PWA installable with `manifest.json`.

Deliver a runnable app: `npm install && npm run dev` on port 3000 against backend on 4000.
