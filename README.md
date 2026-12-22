# Yggdrasil

A curated knowledge aggregator built with **Express + MongoDB** (`backend/`) and **React + Vite + React Router** (`frontend/`).

## Features
- Curated knowledge branches (`History`, `Geography`, `Current Affairs`, `Science`, `Cinema`, `Finance`) with URL routing (`/`, `/branch/:slug`, `/search`, `/bookmarks`, `/admin`)
- Full-text keyword search (`/api/articles/search?q=...`)
- User authentication (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`) and persistent bookmarks
- Admin ingestion panel (`/admin`) protected by role-based JWT auth with manual trigger locking and run history logs
- Standalone ingestion scripts for cron scheduling (`npm run ingest:reference`, `npm run ingest:news`)

## Local Development

### Prerequisites
- Node.js `>=20.19.0`
- MongoDB (local or MongoDB Atlas)

### Backend
```bash
cd backend
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, and optional GEMINI_API_KEY
npm install
npm run dev
```

Seed initial content:
```bash
npm run ingest:reference
npm run ingest:news
```

Create or promote an admin user (for `/admin`):
```bash
ADMIN_USERNAME=admin ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=strong-password npm run seed:admin
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:5001` in development.

## Production Deployment (Render)

A ready-to-use Blueprint is included in `render.yaml` (`yggdrasil-api` Web Service + `yggdrasil-web` Static Site).

1. **Database (MongoDB Atlas)**
   - Create a cluster and copy the connection string for `MONGO_URI`.
   - Allow network access from Render (`0.0.0.0/0` on Atlas, or Render's outbound IPs).
2. **Push to GitHub & Create Render Blueprint**
   - Push this repository to GitHub (`.gitignore` excludes `.env`).
   - In Render, click **New → Blueprint** and select the repo.
   - During setup, provide:
     - On `yggdrasil-api`: `MONGO_URI`, `CORS_ORIGIN` (your `yggdrasil-web` Render URL, e.g. `https://yggdrasil-web.onrender.com`), and optional `GEMINI_API_KEY`. (`JWT_SECRET` is auto-generated.)
     - On `yggdrasil-web`: `VITE_API_BASE_URL` (your `yggdrasil-api` Render URL, e.g. `https://yggdrasil-api.onrender.com`, no trailing slash).
   - Once deployed, trigger a rebuild of `yggdrasil-web` if you updated `VITE_API_BASE_URL` after the first build.
3. **Admin Account (one-time)**
   - Categories, Wikipedia reference articles (when empty), and Current Affairs news all auto-populate on startup.
   - To create an admin account, run once against Atlas:
     ```bash
     ADMIN_USERNAME=admin ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=strong-password npm run seed:admin
     ```
4. **Automatic Current Affairs Updates**
   - **Built-in (enabled by default):** `yggdrasil-api` runs `ingestNewsArticles()` on startup/wake-up and every `AUTO_INGEST_INTERVAL_HOURS` hours (default `6`). Works out of the box with zero extra setup — even on Render's free tier, waking the API refreshes news.
   - **Free external cron (recommended if you want updates while Render sleeps):** add `MONGO_URI` as a GitHub repo Secret (*Settings → Secrets and variables → Actions*); `.github/workflows/ingest-news.yml` runs `npm run ingest:news` every 6 hours automatically.
   - **Paid Render Cron Job:** uncomment the `yggdrasil-news-ingest` block in `render.yaml` and set `AUTO_INGEST_ENABLED=false` on `yggdrasil-api`.

*(SPA fallback routing is also configured for Vercel via `frontend/vercel.json` and Netlify/Cloudflare Pages via `frontend/public/_redirects`.)*
