#gatek3pt — Clothing Store Discovery Platform

gatek3pt is a full-stack web app for discovering, reviewing, and rating clothing stores — inspired by Beli, tailored for fashion enthusiasts.

---

## Stack

**Frontend:** React, TailwindCSS, Axios, Google Maps API  
**Backend:** Node.js, Express, MongoDB Atlas, Mongoose  
**Auth:** JWT (JSON Web Token)

([Back to Top](#table-of-contents))

---

## Features

- **Store search & discovery** – live Google Places results, category filters, and enriched metadata shown on the interactive map.
- **Custom ranking system** – head-to-head comparison modal updates an Elo-style score per store; drag-and-drop ordering keeps the list tidy.
- **Personalized recommendations** – comparison queue prioritizes candidates that match your past categories, tags, and price ranges.
- **Reviews with Cloudinary uploads** – add text, impressions, and up to 5 photos; Cloudinary URLs sync across the dashboard, store page, and rankings.
- **Friends feed** – activity stream (friend or global scope) supports likes and inline comments so it feels social from day one.
- **Authentication + email verification** – JWT-protected routes plus `/api/auth/resend-verification` and `/api/auth/verify-email/:token` keep accounts secure.

([Back to Top](#table-of-contents))

---

## Table of Contents
- [Stack](#stack)
- [Features](#features)
- [Quick Start (Developers)](#quick-start-developers)
- [Beginner Setup (Mac)](#beginner-setup-mac)
- [Beginner Setup (Windows)](#beginner-setup-windows)
- [Configuration & Secrets](#configuration--secrets)
- [Running the App](#running-the-app-locally)
- [Troubleshooting](#troubleshooting)
- [Admin Guide](#admin-accounts--moderation)

---

## Quick Start (Developers)

```bash
git clone https://github.com/<your-username>/gatek3pt.git
cd gatek3pt
```

Install dependencies:

```bash
cd backend && npm install
cd ../frontend && npm install
```

**Next:** Jump to [Configuration & Secrets](#configuration--secrets) to set up your `.env` files, then see [Running the App](#running-the-app-locally).

([Back to Top](#table-of-contents))

---

## Beginner Setup (Mac)

This is the slow, hand-holding version. Every step is written out so you can check things off with a pencil.

### Before you touch the project
1. **Install Google Chrome** if you do not already have it. Open Safari → type “download Google Chrome” → install → drag Chrome into Applications.
2. **Install Visual Studio Code:**
   - Go to https://code.visualstudio.com
   - Download “Stable” for macOS, open the ZIP, drag “Visual Studio Code.app” to Applications.
3. **Install Homebrew (one-time helper):**
   - Open Spotlight (⌘ + Space), type `Terminal`.
   - Paste the command from https://brew.sh (big text on the page) and press Enter. Wait until it finishes.
4. **Install Git & Node via Homebrew:**
   ```bash
   brew install git
   brew install node@20
   ```
5. **Restart Terminal** so the `node` and `npm` commands work.

### Download the code
1. Open Chrome → go to your GitHub repository page.
2. Click the green “Code” button → “Download ZIP”.
3. When it finishes, open Finder → Downloads → double-click the ZIP. A folder named `gatek3pt-main` (or similar) appears.
4. Move that folder to Documents so it’s easy to find.

### Open the project in VS Code
1. Launch VS Code.
2. Choose **File → Open Folder…**, pick the `gatek3pt-main` folder, and click **Open**.
3. When VS Code asks “Do you trust the authors?” click **Yes**.
4. In VS Code, click **View → Terminal** (or press `` Ctrl+` ``) to open a terminal at the bottom.

### Install everything (no typing mistakes!)
You need *two* terminals—think “left” for frontend, “right” for backend.

1. In the current terminal window (call it the left panel):
   ```bash
   cd frontend
   npm install
   ```
2. Click the split-terminal icon (looks like a square with two rectangles). In the new right panel:
   ```bash
   cd backend
   npm install
   ```
3. Wait until both terminals finish. If you see `added 150 packages` or similar, you’re done.

### Make the secret files
1. In VS Code, right-click the `frontend` folder → **New File** → type `.env`.
2. Right-click the `backend` folder → **New File** → `.env`.
3. **Go to the [Configuration & Secrets](#configuration--secrets) section below.** Copy the text for `frontend` and `backend` and paste it into your files.

### Start the app (every time you want to use it)
1. **Backend (right terminal):**
   ```bash
   npm run dev
   ```
   Leave it running. If macOS asks for network permission, click “Allow”.
2. **Frontend (left terminal):**
   ```bash
   npm start
   ```
   This opens http://localhost:3000 in Chrome.

### Stop everything
- Click inside each terminal and press `Ctrl + C`.
- Close Chrome if you’re done.

### Quick sanity checklist
- [ ] Chrome opens to http://localhost:3000
- [ ] You can register an account and get the “check your email” message
- [ ] `npm run dev` is still printing “Server running on 4000”
- [ ] Feed, rankings, and map all load without errors

Tape this sheet next to your monitor so you never have to guess a command again.

([Back to Top](#table-of-contents))

---

## Beginner Setup (Windows)

Follow these one-click-at-a-time instructions if you’re on Windows 10/11 and rarely touch the command prompt.

### Install required apps
1. **Google Chrome:** open Edge → search “download Google Chrome” → install → run the installer.
2. **Visual Studio Code:** go to https://code.visualstudio.com → download for Windows → run the installer (accept defaults).
3. **Git & Node.js:**
   - Git: https://git-scm.com/download/win → run installer → keep “Use Git from Git Bash only” (default) → finish.
   - Node: https://nodejs.org → download the “LTS” installer → run with defaults → reboot if prompted.

### Download the project folder
1. Open Chrome, sign into GitHub, and visit your Finds repository.
2. Click the green **Code** button → “Download ZIP”.
3. When it finishes, go to your Downloads folder, right-click the ZIP → “Extract All…” → choose `Documents\finds`.

### Open the folder in VS Code
1. Launch VS Code.
2. Click **File → Open Folder…** and select `Documents\finds`.
3. When you see the trust prompt, click **Yes, I trust**.
4. Press `` Ctrl+` `` (or View → Terminal) to open a terminal at the bottom. By default it uses PowerShell; that’s fine.

### Install dependencies with two terminals
1. In the current terminal (left panel):
   ```powershell
   cd frontend
   npm install
   ```
2. Click the split-terminal icon (same row, looks like two squares) to open the right panel:
   ```powershell
   cd backend
   npm install
   ```
3. Wait until both commands finish (they will print “added 200 packages” or similar).

### Create the `.env` files using VS Code Explorer
1. In the Explorer sidebar, right-click `frontend` → **New File** → type `.env`.
2. Right-click `backend` → **New File** → `.env`.
3. **Go to the [Configuration & Secrets](#configuration--secrets) section below.** Copy the text for `frontend` and `backend` and paste it into your files.

### Start both servers every time you develop
- **Backend (right terminal):**
  ```powershell
  npm run dev
  ```
- **Frontend (left terminal):**
  ```powershell
  npm start
  ```
Chrome opens automatically at http://localhost:3000 once the frontend builds.

### Shut it all down
- Click in each terminal window and press `Ctrl + C`.
- Close Chrome when you’re done testing.

### Windows checklist
- [ ] VS Code shows `frontend` and `backend` folders in the sidebar
- [ ] `npm run dev` logs “Server running on http://localhost:4000”
- [ ] Chrome loads the app without red error screens
- [ ] Registering a new user sends you to the email verification screen
- [ ] Feed, map, and rankings render data without 404/500 errors

([Back to Top](#table-of-contents))

---


## Configuration & Secrets

### Backend (`backend/.env`)

Create a `.env` file inside `backend/` with the following keys:

```env
# MongoDB Atlas or local connection string
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/finds

# JWT signing key
JWT_SECRET=super-secret-string

# Cloudinary (for avatar + review image uploads)
CLOUD_NAME=your-cloud-name
CLOUD_API_KEY=your-cloud-api-key
CLOUD_API_SECRET=your-cloud-api-secret

# Google Maps / Places API
GOOGLE_API_KEY=your-google-api-key

# Email Service (for account verification)
EMAIL_USER=your-gmail-address@gmail.com
EMAIL_PASS=your-16-char-app-password
FRONTEND_URL=http://localhost:3000

# Optional: comma separated list of admin emails
ADMIN_EMAILS=admin@example.com,owner@example.com
```

### Frontend (`frontend/.env`)

Create a `.env` file inside `frontend/` with the following key:

```env
REACT_APP_GOOGLE_MAPS_KEY=your-google-maps-api-key
```

### Detailed Configuration Checklist

1. **Google Maps API Key**
   - Get a free key at [Google Maps Platform](https://cloud.google.com/maps-platform).
   - In `frontend/.env`: Find `REACT_APP_GOOGLE_MAPS_KEY=PASTE_KEY_HERE`.
   - Replace `PASTE_KEY_HERE` with your actual API key.

2. **MongoDB URI**
   - Register for an account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register).
   - Follow this guide to get your URI: [FreeCodeCamp MongoDB Guide](https://www.freecodecamp.org/news/get-started-with-mongodb-atlas/#:~:text=Create%20a%20New%20User%20for,click%20on%20Connect%20your%20application).
   - In `backend/.env`: Find `MONGO_URI=your_mongo_uri` and replace it with your connection string.

3. **Cloudinary (Image Uploads)**
   - Register here: [Cloudinary Registration](https://cloudinary.com/users/register).
   - Go to your **Settings** or **Programmable Media Dashboard** to find your credentials.
   - In `backend/.env`, replace the placeholders with your actual values:
     - `CLOUD_NAME=cloudinary_name` → Your Cloud Name
     - `CLOUD_API_KEY=cloudinary_key` → Your API Key
     - `CLOUD_API_SECRET=cloudinary_secret` → Your API Secret

4. **JWT Secret**
   - In `backend/.env`: Find `JWT_SECRET=some_secret`.
   - Replace `some_secret` with any secure random string (this secures user logins).

5. **Admin Emails**
   - In `backend/.env`: Find `ADMIN_EMAILS=admin@admin.com`.
   - Replace it with your own email address to unlock admin controls for your account.

6. **Email Service (Gmail)**
   - **EMAIL_USER:** In `backend/.env`, replace `your_email` with your Gmail address.
   - **EMAIL_PASS:** You need a "Google App Password" (not your normal password).
     1. Make sure 2-Step Verification is enabled on your Google Account.
     2. Generate a 16-character password here: [App Passwords](https://myaccount.google.com/apppasswords).
     3. [Step-by-step instructions](https://support.google.com/accounts/answer/185833?hl=en) if needed.
     4. Replace `your_password` in `backend/.env` with this 16-character code.

7. **Frontend URL**
   - In `backend/.env`: Ensure `FRONTEND_URL=http://localhost:3000/` (keep as is for local testing).

> **Tip:** Never commit `.env` files; they are already listed in `.gitignore`.

([Back to Top](#table-of-contents))

---

## Running the App Locally

You will need two terminals: one for the backend API and another for the React frontend.

### 1. Start the backend

```bash
cd backend
npm run dev   # uses nodemon for auto-restarts
```

The API listens on `http://localhost:4000`.

### 2. Start the frontend

```bash
cd frontend
npm start
```

The React app runs on `http://localhost:3000` and proxies API calls to the backend.

([Back to Top](#table-of-contents))

---

## Google Places & Price Ranges

Store discovery relies on Google Places. Make sure your `GOOGLE_API_KEY` has access to:

- Places API
- Maps JavaScript API

Price ranges returned by Google (`price_level` 0–4) are mapped to **Free, ¥, ¥¥, ¥¥¥, ¥¥¥¥** and stored with each location so the UI can display accurate cost tiers.

([Back to Top](#table-of-contents))

---

## Useful Commands

| Command | Location | Description |
| ------ | -------- | ----------- |
| `npm run dev` | `backend/` | Start Express with nodemon |
| `npm start` | `backend/` | Start Express once (no watcher) |
| `npm start` | `frontend/` | Start CRA dev server |
| `npm run build` | `frontend/` | Production build of the React app |

([Back to Top](#table-of-contents))

---

## Troubleshooting

- **Mongo connection errors:** Double-check `MONGO_URI` and that your IP is whitelisted in Atlas.
- **Google API errors:** Confirm billing is enabled and the key allows Places API requests.
- **Images not uploading:** Verify Cloudinary credentials and that the upload preset/folder exists.
- **Email verification not working:** Ensure `EMAIL_USER` and `EMAIL_PASS` are set correctly. The email service uses Gmail SMTP and requires a Google App Password (see [Configuration](#configuration--secrets)).

([Back to Top](#table-of-contents))

---

## Admin Accounts & Moderation

- Set `ADMIN_EMAILS` (comma separated) to auto-promote specific addresses while registering/logging in. Those users receive `role: "admin"` in auth responses.
- Admins can edit or delete any review via the standard `PUT`/`DELETE /api/reviews/:reviewId` endpoints (non-admins remain limited to their own content).
- New admin-only user management routes:
  - `PUT /api/users/:userId` — update profile fields or toggle `role` between `user`/`admin`.
  - `DELETE /api/users/:userId` — remove a user and all of their reviews.
- The React frontend exposes a moderation dashboard at `http://localhost:3000/admin` for editing/deleting users or reviews without manual API calls (including changing avatar/cover image URLs).

These routes require a valid JWT plus the admin role; regular users will receive `403` responses.

For additional questions or setup tips, open an issue or reach out to the maintainer. Happy hacking!

([Back to Top](#table-of-contents))
