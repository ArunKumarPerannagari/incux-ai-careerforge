# IncuX AI CareerForge — Production Deployment Guide

**Architecture:** Vercel (Frontend) + Render or Railway (Backend API) + MongoDB Atlas (Database) + Google Gemini API (AI) + Judge0 (Isolated Code Execution)

---

## 1. Pre-Deployment Checklist
1. Ensure the latest code is in a **private** company-approved GitHub repository.
2. Confirm no `.env`, `.env.local`, or secret keys are committed (`git status` / `git grep` check).
3. Provision credentials from approved accounts (never share secrets in chat or commit them to Git):
   - **MongoDB Atlas** cluster URI (`MONGODB_URI`)
   - **Google AI Studio / Vertex** Gemini API key (`GEMINI_API_KEY`)
   - **Judge0** isolated instance or RapidAPI endpoint (`JUDGE0_API_URL`, `JUDGE0_API_KEY`)
   - Strong random 64-character strings for `JWT_SECRET` and `COOKIE_SECRET` (e.g. `openssl rand -hex 32`)

---

## 2. Database Setup (MongoDB Atlas)
1. Create a MongoDB Atlas cluster (M0/M10+) in a region close to your Render/Railway backend.
2. Create a dedicated database user with **Read and write to any database** (scoped to the `incux_careerforge` database) and a strong password.
3. Configure Network Access allowlist (or Render/Railway egress IPs; avoid leaving `0.0.0.0/0` open indefinitely unless required by dynamic serverless IPs).
4. Copy the SRV connection string:
   ```text
   mongodb+srv://<db_user>:<db_password>@<cluster>.mongodb.net/incux_careerforge?retryWrites=true&w=majority
   ```

---

## 3. Backend Deployment (Render or Railway)

### Option A: Render (`render.yaml` Blueprint)
This repository includes [render.yaml](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/render.yaml) preconfigured for the `server/` service:
- **Root Directory:** `server`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start` (`node dist/index.js`)
- **Health Check Path:** `/api/health`

### Option B: Railway
1. Create a new Railway project from your **private** GitHub repo.
2. Set the service **Root Directory** to `server`.
3. Set **Build Command:** `npm install && npm run build`
4. Set **Start Command:** `npm start`
5. Set **Healthcheck Path:** `/api/health`

### Required Backend Environment Variables
| Variable | Production Value | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables strict `MONGODB_URI` check, `Secure` cookies, and blocks default `dev-only` secrets |
| `PORT` | `10000` (Render) or Railway assigned | Automatically read from `process.env.PORT` |
| `CLIENT_ORIGIN` | `https://your-app.vercel.app` | Exact HTTPS Vercel origin (no trailing slash; comma-separated for multiple domains) |
| `MONGODB_URI` | `mongodb+srv://...` | Required in production (`mongodb-memory-server` is disabled when `NODE_ENV=production`) |
| `JWT_SECRET` | 64-char random hex | Must NOT start with `dev-only` |
| `JWT_EXPIRES_IN` | `7d` | Token TTL |
| `COOKIE_SECRET` | 64-char random hex | Must NOT start with `dev-only` |
| `COOKIE_SAME_SITE` | `none` | **Required** when Vercel frontend and Render/Railway backend are on different domains (`SameSite=None; Secure`) |
| `GEMINI_API_KEY` | `<your-gemini-key>` | Enables live Gemini generation; omits/falls back cleanly to `local_practice` on errors |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Recommended fast structured-JSON Gemini model |
| `JUDGE0_API_URL` | `https://...` | Isolated Judge0 CE / RapidAPI endpoint |
| `JUDGE0_API_KEY` | `<your-judge0-key>` | Sent via `X-RapidAPI-Key` and `X-Auth-Token` headers |
| `SEED_ADMIN_EMAIL` | `admin@yourdomain.com` | Used only when running initial seed |
| `SEED_ADMIN_PASSWORD` | Strong unique admin password | Rotate immediately after initial provisioning |
| `SEED_ADMIN_NAME` | `IncuX Placement Admin` | Admin display name |

---

## 4. Frontend Deployment (Vercel)
1. Import the **private** GitHub repository into Vercel.
2. Set **Root Directory** to `client`.
3. Confirm build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build` (`tsc -b && vite build`)
   - **Output Directory:** `dist`
4. [client/vercel.json](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/client/vercel.json) is already configured to rewrite SPA routes (`/(.*) -> /index.html`).
5. Set the Vercel Environment Variable:
   - `VITE_API_BASE_URL` = `https://your-backend-service.onrender.com` (no trailing slash).
6. Redeploy Vercel after setting `VITE_API_BASE_URL` (Vite embeds `VITE_*` variables at build time), then update `CLIENT_ORIGIN` on Render/Railway to match the exact Vercel production URL.

---

## 5. Cross-Origin Authentication & Cookie Architecture
Because the Vercel frontend (`*.vercel.app`) and Render/Railway backend (`*.onrender.com` / `*.up.railway.app`) live on different top-level domains:
1. **Express Proxy Trust:** `app.set('trust proxy', 1)` is enabled in [app.ts](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/server/src/app.ts) so HTTPS termination and `express-rate-limit` operate accurately behind reverse proxies.
2. **Cookies:** `COOKIE_SAME_SITE=none` sets `incux_token` (`HttpOnly; Secure; SameSite=None`) and `incux_csrf` (`Secure; SameSite=None`).
3. **Cross-Origin CSRF Token Sync:** Because JavaScript on `vercel.app` cannot read `document.cookie` from `onrender.com`, [auth.ts](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/server/src/routes/auth.ts) returns `csrfToken` in JSON login/register/session responses and [api.ts](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/client/src/lib/api.ts) sends it in `X-CSRF-Token` on all `POST`/`PUT`/`PATCH`/`DELETE` calls.
4. **Same-Origin Alternative (Recommended for Safari ITP):** If strict browser third-party cookie blocking (e.g., Safari ITP) affects users, add a `/api/:path*` rewrite rule in `client/vercel.json` pointing to your backend `/api/:path*`, leave `VITE_API_BASE_URL` empty, and set `COOKIE_SAME_SITE=lax`.

---

## 6. Administrator Provisioning & Initial Seeding
- Public `/register` strictly creates `student` accounts only.
- On first startup with an empty MongoDB Atlas database, `seedDatabaseIfEmpty()` runs automatically from [index.ts](file:///C:/Users/abhip/.gemini/antigravity/scratch/incux-ai-careerforge/server/src/index.ts), OR run manually once from the backend shell:
  ```bash
  npm --prefix server run seed
  ```
- Sign in at `https://your-app.vercel.app/admin/login` using `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, then verify `/api/health` returns:
  ```json
  { "ok": true, "databaseMode": "atlas", "aiMode": "gemini", "codeExecutionMode": "judge0" }
  ```

---

## 7. Troubleshooting
- **403 `Invalid or missing CSRF token` on POST/PUT/DELETE:** Ensure `VITE_API_BASE_URL` matches the backend HTTPS URL, `CLIENT_ORIGIN` matches the frontend HTTPS URL (no trailing slash), and `COOKIE_SAME_SITE=none` is set on the backend.
- **401 after login on cross-origin domains:** Confirm `NODE_ENV=production` (required for `Secure` cookies when `SameSite=None`), `credentials: 'include'` is active, and test with Vercel `/api` rewrite if third-party cookies are blocked in the user's browser.
- **Server exits immediately on boot:** Check logs for missing `MONGODB_URI` or default `dev-only` `JWT_SECRET`/`COOKIE_SECRET` when `NODE_ENV=production`.
- **AI or Coding falls back to local/simulated mode:** Check `GET /api/health` (`aiMode` / `codeExecutionMode`) and verify `GEMINI_API_KEY` (>10 chars) and `JUDGE0_API_URL` (>8 chars) are set without extra spaces.

---

## 8. Rollback Procedure
1. **Frontend (Vercel):** Open **Deployments** in Vercel, select the previous known-good deployment, and click **Promote to Production** (instant atomic rollback).
2. **Backend (Render / Railway):** Open the service **Deployments / Events** tab and select **Rollback / Redeploy** on the previous stable commit image.
3. **Database (MongoDB Atlas):** Use Atlas **Continuous Backup / Snapshot Restore** before any destructive schema migration, and verify `GET /api/health` after rollback.
