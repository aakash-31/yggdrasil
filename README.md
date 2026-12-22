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

## Production Deployment (Render + Vercel)

1. **Database (MongoDB Atlas)**
   - Create or reuse a cluster and use `/yggdrasil` as the database name in `MONGO_URI`.
   - Allow network access from Render (`0.0.0.0/0` on Atlas).
2. **Backend (Render Web Service)**
   - Root Directory: `backend`
   - Build Command: `npm ci --omit=dev`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Env vars:
     - `NODE_ENV=production`
     - `MONGO_URI`
     - `JWT_SECRET` (long random string)
     - `CORS_ORIGIN` (your Vercel frontend URL, no trailing slash)
     - Optional: `GEMINI_API_KEY` (only used by manual `/admin` ingestion)
3. **Frontend (Vercel)**
   - Root Directory: `frontend` (Vite, `npm run build`, and `dist` are auto-detected)
   - Env var: `VITE_API_BASE_URL` (your Render backend URL, no trailing slash)
   - SPA rewrites are configured in `frontend/vercel.json`.
4. **Admin Account (one-time)**
   - Categories, Wikipedia reference articles (when empty), and Current Affairs news all auto-populate on startup.
   - To create an admin account, run once against Atlas:
     ```bash
     ADMIN_USERNAME=admin ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=strong-password npm run seed:admin
     ```
5. **Automatic Current Affairs Updates**
   - **Built-in (enabled by default):** `server.js` runs `ingestNewsArticles()` on startup/wake-up and every `AUTO_INGEST_INTERVAL_HOURS` hours (default `6`).
   - **Free external cron (runs even while Render sleeps):** add `MONGO_URI` as a GitHub repo Secret (*Settings → Secrets and variables → Actions*); `.github/workflows/ingest-news.yml` runs `npm run ingest:news` every 6 hours automatically.

*(SPA fallback routing for Netlify/Cloudflare Pages is also included via `frontend/public/_redirects`.)*
