# gatek3pt Frontend (Next.js)

Next.js 14 (App Router, TypeScript) PWA for the gatek3pt clothing-store discovery app.
Talks to the existing Express/MongoDB backend on `http://localhost:4000`.

## Setup

```bash
npm install
cp .env.local.example .env.local   # then fill in values
npm run dev                          # http://localhost:3000
```

Make sure the backend is running on port 4000 (`cd ../backend && npm start`).

## Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL for API calls (default `http://localhost:4000/api`) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox public token for the Discover map |
| `BACKEND_URL` | Proxy target for `/api/*` rewrites |

Without `NEXT_PUBLIC_MAPBOX_TOKEN` the app still runs; the map shows a setup notice.

## Features

- **Auth** — register (email verification), login, verify-email, resend.
- **Discover** — Mapbox map + search backed by Google Places (`/api/maps`), client-side category/price filters.
- **Store detail** — reviews, multipart image upload, likes, comments.
- **Rankings** — Elo head-to-head comparisons, personal list, public leaderboard.
- **Feed** — friends/everyone social activity.
- **Friends** — requests, suggestions, accept/decline.
- **Profile** — edit details, avatar upload, your reviews.
- **Admin** — role management, user/review moderation (admin accounts only).

## Structure

```
src/
  app/            App Router pages
  components/     ui/, layout/, map/, reviews/, providers/
  lib/            api client, types, utils
  store/          zustand stores (auth, store cache)
  hooks/          useRequireAuth
```

## Backend contract notes

- Stores come from `/api/maps/search` & `/api/maps/nearby` (Google Places). There is **no** `/api/stores`.
- Store price is a string `priceRange` (e.g. `$$`, `¥¥¥`, `Unknown`) — not a numeric level.
- Current user is `GET /api/users/me`; auth register uses `{ email, password, name }`.
- There is no notifications endpoint.
