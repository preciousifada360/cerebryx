# Cerebryx Production Deployment Guide

This document outlines the step-by-step procedure for preparing and deploying the Cerebryx Node.js Express backend service to production on **Render.com**, preparing the production **Supabase PostgreSQL** database, and configuring the React Native Expo client app.

---

## PART 1: Code & Environment Validation

### 1. Health Endpoints
Verify that the `GET /health` route is active. The route is configured in `backend/routes/health.routes.js` and mounted in `server.js` at `/health`.
- Target Response:
  ```json
  {
    "status": "ok",
    "timestamp": "2026-05-28T11:27:00.000Z",
    "uptime": 12.34
  }
  ```

### 2. Startup Scripts
In `/backend/package.json`, verify that the `scripts` section defines a standard production entry start script:
```json
"scripts": {
  "start": "node server.js",
  "dev": "nodemon server.js"
}
```

### 3. Port Binding
Verify that `/backend/server.js` binds to the dynamic `PORT` environment variable supplied by Render:
```javascript
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => { ... });
```

---

## PART 2: Database Setup & Performance Tuning (Supabase)

Before deploying the application layer, set up the production tables and indexes in Supabase.

### 1. Enable pgvector
In your production Supabase database dashboard, navigate to the **SQL Editor** and run the following command to enable the vector search extension:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 2. Run Database Schema
Execute the complete schema queries defined in `backend/schema.sql` to initialize tables for users, sessions, messages, and embeddings.

### 3. Build pgvector HNSW Index
To prevent sequential table scans as user memories grow, build a Hierarchical Navigable Small World (HNSW) index on the embeddings table:
```sql
CREATE INDEX ON embeddings USING hnsw (vector vector_cosine_ops);
```
> [!TIP]
> HNSW is highly recommended over IVFFlat for memory databases since it does not require frequent index rebuilds when new rows/embeddings are appended.

---

## PART 3: Render.com Deployment Steps

### 1. Create Web Service
1. Sign in to your [Render Dashboard](https://dashboard.render.com).
2. Click **New +** and select **Web Service**.
3. Connect your GitHub repository containing the Cerebryx source files.

### 2. Configure Build and Run Settings
- **Name**: `cerebryx-backend`
- **Region**: Select a region close to your target audience.
- **Branch**: `main`
- **Runtime**: `Node`
- **Build Command**: `npm install` (or `cd backend && npm install` if deploying from workspace root)
- **Start Command**: `node server.js` (or `cd backend && node server.js`)

### 3. Add Environment Variables
Add the following key-value variables under the **Environment** tab:

| Variable Name | Example / Suggested Value | Purpose |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Enables JSON structured logging |
| `PORT` | `3000` | Port bound by Web Service |
| `SUPABASE_URL` | `https://your-proj.supabase.co` | Production database connection URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `your-service-role-jwt` | Admin token for database actions |
| `OPENAI_API_KEY` | `sk-proj-xxx` | Key for embedding/Whisper services |
| `GEMINI_API_KEY` | `AIzaSyD-xxx` | Key for grounded chat expansions |
| `JWT_SECRET` | `generate-random-secret-string` | Secret signing key for user sessions |
| `SEARCH_MIN_SIMILARITY` | `0.75` | Base floor cutoff for vector retrieval |
| `ENABLE_QUERY_EXPANSION` | `true` | Enable Gemini-driven query phrasing |

### 4. Health Check Path
Under **Advanced Options**, configure the **Health Check Path** to `/health`. Render uses this to ensure the zero-downtime rolling update succeeds before tearing down older containers.

---

## PART 4: Client App Integration & Post-Deployment Verification

Once the Render service is live:

### 1. Test Live Health
Ping the deployment endpoint:
```bash
curl https://your-app-name.onrender.com/health
```

### 2. E2E Ingestion Verification
Test registration and chat E2E pathways using curls or Postman:
```bash
curl -X POST https://your-app-name.onrender.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"prod_test@cerebryx.com", "password":"StrongSecurePassword123"}'
```

### 3. Update Mobile App Configuration
Modify the client environment file (`mobile/.env` or equivalent) to point to the production server:
```env
EXPO_PUBLIC_API_BASE_URL=https://your-app-name.onrender.com
```
Rebuild and run the Expo mobile app to connect to production.
