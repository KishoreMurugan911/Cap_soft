# Submission Portal — Supabase + Netlify Deployment Guide

A full-stack document submission portal with role-based access (Admin / Reviewer / User), built with **React + TypeScript + Vite** on the frontend and a **Python Flask Netlify Function** on the backend, using **Supabase** as the database and file storage layer.

---

## Architecture Overview

```
Browser (React)
  │
  ├─ REST API calls → /.netlify/functions/api  (Python Flask via serverless-wsgi)
  │                        │
  │                        └─ Supabase REST API (service_role key — server side only)
  │
  └─ File uploads → Supabase Storage (submissions bucket, anon key — browser direct)
```

Files are uploaded **directly from the browser** to Supabase Storage using the anon key. The backend then only stores metadata (URL, filename, size) in the `submission_files` table. This avoids the 10 MB Netlify Function payload limit entirely.

---

## Prerequisites

- **Node.js 20+** and **npm**
- A **Supabase** project (free tier is fine)
- A **Netlify** account

---

## Step 1 — Set Up Supabase

### 1a. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → **New Project**.
2. Give it a name (e.g. `submission-portal`), choose a region, set a strong database password.
3. Wait ~1 minute for it to provision.

### 1b. Run the database schema

1. In your project dashboard go to **SQL Editor → New Query**.
2. Paste the entire contents of [`supabase_setup.sql`](./supabase_setup.sql) and click **Run**.

This creates all 6 tables, indexes, seeds demo users/submissions/comments, and configures the Storage bucket and access policies in one shot.

### 1c. Create the Storage bucket (if the SQL didn't auto-create it)

1. Go to **Storage → New bucket**.
2. Name it exactly **`submissions`** (case-sensitive).
3. Toggle **Public bucket** to **ON**.
4. Click **Save**.

### 1d. Collect your Supabase keys

Go to **Project Settings → API**:

| Key | Where to find it | Used by |
|---|---|---|
| **Project URL** | Settings → API → Project URL | Both frontend and backend |
| **anon / public** key | Settings → API → Project API keys | Frontend (browser) |
| **service_role** key | Settings → API → Project API keys | Backend (Netlify Function) |

> ⚠️ Never expose the `service_role` key in client-side code. It bypasses all Row Level Security.

---

## Step 2 — Configure Environment Variables

### For local development

Copy the example file and fill it in:

```bash
cp .env.example .env
```

```env
# .env  (local only — never commit this file)

# Frontend (Vite bakes these into the JS bundle at build time)
VITE_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Backend (Netlify Function reads these at runtime via os.environ)
SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> `VITE_SUPABASE_URL` and `SUPABASE_URL` are the same value — just listed twice because Vite only injects variables prefixed with `VITE_`.

### For Netlify (production)

You'll add these in the Netlify dashboard in Step 4 below.

---

## Step 3 — Local Development

```bash
# Install JS dependencies
npm install

# Install Python dependencies for the Netlify Function
pip install -r requirements.txt

# Start the local dev server (Vite only — for API calls use netlify dev below)
npm run dev
```

For full local testing including the Python API function:

```bash
# Install Netlify CLI (once)
npm install -g netlify-cli

# Run everything locally (Vite + Netlify Functions)
netlify dev
```

The app will be at `http://localhost:8888`. API calls to `/api/*` are automatically proxied to your Python function.

### Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@copcorporate.com | admin123 |
| Reviewer | sarah@copcorporate.com | reviewer123 |
| User | david@copcorporate.com | user123 |
| User | elena@copcorporate.com | user123 |

---

## Step 4 — Deploy to Netlify

### 4a. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/submission-portal.git
git push -u origin main
```

### 4b. Connect repo to Netlify

1. Log in to [netlify.com](https://netlify.com) → **Add new site → Import an existing project**.
2. Choose **GitHub**, authorize Netlify, and select your repository.
3. Build settings are auto-detected from `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Click **Deploy site** (it will fail on first try — that's expected until we add env vars).

### 4c. Add environment variables in Netlify

In your Netlify site dashboard go to **Site configuration → Environment variables → Add a variable**. Add all four:

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://xxxxxxxxxxxxxxxxxxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJ...` (anon key) |
| `SUPABASE_URL` | `https://xxxxxxxxxxxxxxxxxxxx.supabase.co` |
| `SUPABASE_SERVICE_KEY` | `eyJ...` (service_role key) |

### 4d. Trigger a redeploy

Go to **Deploys → Trigger deploy → Deploy site**. This time it will succeed.

### 4e. Verify

Once deployed, visit your Netlify URL (e.g. `https://your-app.netlify.app`) and log in with the admin account to confirm everything works.

---

## File Structure

```
submission-portal/
├── netlify/
│   └── functions/
│       └── api.py            ← Python Flask API (Supabase-only, no JSON fallback)
├── src/
│   ├── lib/
│   │   └── supabaseStorage.ts ← Browser → Supabase Storage direct upload utility
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── pages/
│   │   ├── SubmissionFormPage.tsx  ← Updated to use supabaseStorage.ts
│   │   └── ...
│   └── App.tsx
├── supabase_setup.sql         ← Run this in Supabase SQL Editor
├── requirements.txt           ← Python deps for Netlify Function
├── netlify.toml               ← Build + redirect config
├── .env.example               ← Copy to .env for local dev
└── package.json
```

---

## How File Uploads Work

Old approach (broken on Netlify): Browser → POST multipart to Netlify Function → write to local disk ❌ (serverless has no persistent disk)

**New approach:**

```
1. User selects file in browser
2. Browser uploads directly to Supabase Storage (anon key, public bucket)
   POST https://<project>.supabase.co/storage/v1/object/submissions/<path>
3. Browser calls POST /api/files with the public URL and metadata
4. Netlify Function saves the metadata row to submission_files table
5. File is served from Supabase CDN (public URL embedded in the metadata)
```

This is both faster (parallel uploads, no serverless overhead) and more reliable (no 10 MB function payload limit, no disk I/O).

---

## Troubleshooting

**"SUPABASE_URL and SUPABASE_SERVICE_KEY must be set"** — environment variables are missing in Netlify. Re-check Step 4c and redeploy.

**Storage upload 400/403 errors** — the `submissions` bucket doesn't exist or isn't public. Re-run `supabase_setup.sql` or create the bucket manually (Step 1c).

**API returns 500 on login** — the `users` table is empty. Re-run `supabase_setup.sql` to seed the demo data.

**Function times out (>10s)** — Supabase free-tier projects pause after 1 week of inactivity. Wake it up by visiting the Supabase dashboard, then retry.

**`netlify dev` command not found** — run `npm install -g netlify-cli` first.

---

## Continuous Deployment

Every `git push` to your connected branch automatically triggers a Netlify build and redeploy. No extra CI/CD setup is needed.
