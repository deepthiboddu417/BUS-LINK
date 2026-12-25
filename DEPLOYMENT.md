# Deploying BUS-LINK (Render + Vercel)

This project is pre-configured to deploy the **Spring Boot backend** to **Render** and the **React frontend** to **Vercel**.

---

## 1. Push your code to GitHub

Commit and push these changes to your GitHub repository before deploying.

```bash
git add .
git commit -m "Configure Render and Vercel deployment"
git push origin main
```

---

## 2. Deploy the Backend on Render

### Option A: One-click Blueprint (Recommended)
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Blueprint**.
2. Connect your GitHub repo (`BUS-LINK`). Render detects `render.yaml` automatically.
3. When prompted, enter your `BUSLINK_ADMIN_PASSWORD`. (`APP_JWT_SECRET` is auto-generated securely.)
4. Click **Apply** and wait for the Docker build to finish.
5. Verify it is live by visiting:
   ```
   https://<your-render-service>.onrender.com/api/health
   ```
   You should see `{"status":"UP","service":"buslink-backend",...}`.

### Option B: Manual Web Service
1. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Web Service**.
2. Select your repo and configure:
   - **Runtime**: `Docker`
   - **Root Directory**: `backend`
   - **Dockerfile Path**: `./Dockerfile`
   - **Health Check Path**: `/api/health`
3. Add Environment Variables:
   - `SPRING_PROFILES_ACTIVE` = `prod`
   - `APP_JWT_SECRET` = *(generate a 64-character hex string)*
   - `CORS_ALLOWED_ORIGINS` = `https://*.vercel.app`
   - `BUSLINK_ADMIN_EMAIL` = `admin@buslink.com`
   - `BUSLINK_ADMIN_PASSWORD` = *(your strong admin password)*

### Optional: Persistent Database (PostgreSQL or MySQL)
By default, `prod` uses **H2 in-memory** so the app starts immediately with seeded demo data (note: data resets whenever the Render container restarts or redeploys).

To persist data across restarts, add a PostgreSQL database (Render Postgres, Neon, or Supabase) or MySQL database, and set these env vars on your Render backend service:

- **PostgreSQL** *(driver already included in `pom.xml`)*:
  - `SPRING_DATASOURCE_URL` = `jdbc:postgresql://<HOST>:<PORT>/<DATABASE>?sslmode=require`
  - `SPRING_DATASOURCE_USERNAME` = `<DB_USER>`
  - `SPRING_DATASOURCE_PASSWORD` = `<DB_PASSWORD>`
- **MySQL** *(driver already included in `pom.xml`)*:
  - `SPRING_DATASOURCE_URL` = `jdbc:mysql://<HOST>:3306/<DATABASE>?useSSL=true&serverTimezone=UTC`
  - `SPRING_DATASOURCE_USERNAME` = `<DB_USER>`
  - `SPRING_DATASOURCE_PASSWORD` = `<DB_PASSWORD>`

> **Note:** Do not paste `postgresql://...` directly — Spring Boot requires the `jdbc:postgresql://...` prefix.

---

## 3. Deploy the Frontend on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repo (`BUS-LINK`).
2. Under **Configure Project**:
   - **Root Directory**: click **Edit** and select `frontend`
   - Vercel automatically picks up `frontend/vercel.json` (`npm run build`, output directory `dist`, SPA rewrites).
3. Under **Environment Variables**, add:
   - **Name**: `VITE_API_BASE_URL`
   - **Value**: `https://<your-render-service>.onrender.com/api`
   *(Trailing `/api` is optional — the app handles both automatically.)*
4. Click **Deploy**.

---

## 4. Lock down CORS (Recommended after Vercel deploy)

Once Vercel gives you your production URL (e.g. `https://bus-link.vercel.app`), update `CORS_ALLOWED_ORIGINS` on Render to restrict access to your exact domain(s):

```
https://bus-link.vercel.app,https://*.vercel.app
```

*(Note: If you redeploy or change `VITE_API_BASE_URL` on Vercel, trigger a Vercel redeploy so the new URL is baked into the static bundle.)*

---

## Free-tier Notes
- **Render free tier cold starts**: Free services spin down after 15 minutes of inactivity. The first request after idle takes ~30–60 seconds to wake up.
- **Mobile GPS & QR Camera**: Both work cleanly on Vercel because Vercel serves over HTTPS automatically.
