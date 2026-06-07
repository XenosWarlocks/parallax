# Event Intelligence Hub - Production Deployment Guide

This document outlines the architecture, step-by-step deployment instructions, security configurations, rate limiting, error handling strategies, and the production launch checklist.

---

## 1. Directory Structure

```
/ (project root)
├── .github/
│   └── workflows/
│       └── news-sync.yml      # GitHub Actions hourly RSS collection cron job
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Redirects root to /dashboard
│   │   ├── login/
│   │   │   └── page.tsx       # Glassmorphic Login page
│   │   ├── auth/
│   │   │   └── callback/
│   │   │       └── route.ts   # Google OAuth callback router
│   │   ├── (authenticated)/
│   │   │   ├── layout.tsx     # Wrap views inside Sidebar component
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx   # Dashboard with real-time BD pipeline metrics
│   │   │   ├── leads/
│   │   │   │   ├── page.tsx   # Lead pipeline board (CRM listing)
│   │   │   │   └── upload/
│   │   │   │       └── page.tsx # File Upload, Storage parser, & Gemini extraction
│   │   │   ├── events/
│   │   │   │   ├── page.tsx   # Event list and inline event creation
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx # Event details & Gemini AI summary trigger
│   │   │   └── news/
│   │   │       └── page.tsx   # AI News Hub & LinkedIn post draft generator
│   │   └── api/
│   │       ├── leads/
│   │       │   ├── extract/
│   │       │   │   └── route.ts  # Gemini Vision lead data parser
│   │       │   └── save/
│   │       │       └── route.ts  # Lead database insertion, deduplication & sheets sync
│   │       ├── events/
│   │       │   └── [id]/
│   │       │       └── summary/
│   │       │           └── route.ts  # Event AI summary synthesizer
│   │       └── news/
│   │           ├── sync/
│   │           │   └── route.ts  # RSS parser + Gemini scoring sync endpoint
│   │           └── draft/
│   │               └── route.ts  # LinkedIn draft compiler
│   ├── components/
│   │   ├── Sidebar.tsx        # Navigation sidebar
│   │   └── LeadForm.tsx       # Lead editor and deduplication popup
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts      # Supabase Browser client helper
│   │   │   ├── server.ts      # Supabase Server client (regular + admin helpers)
│   │   │   └── middleware.ts  # Route guards and cookie refresher
│   │   ├── gemini.ts          # Google Gemini generative clients and prompts
│   │   └── google-sheets.ts   # Google Sheets API appender (JWT)
│   └── middleware.ts          # Main Next.js middleware router
├── supabase/
│   └── schema.sql             # SQL database schema and RLS configuration
├── render.yaml                # Infrastructure-as-code deployment file
├── tsconfig.json              # TypeScript compilation setup
└── tailwind.config.ts         # Style configurations
```

---

## 2. Infrastructure Setup

### Step A: Supabase (Database & Storage)
1. Create a new project on [Supabase Console](https://supabase.com/).
2. Navigate to the **SQL Editor** in the left panel.
3. Paste the contents of [schema.sql](file:///c:/Users/mannu/Downloads/JSproj/Work/parallax/supabase/schema.sql) and run the script. This creates tables (`events`, `leads`, `news_articles`, `linkedin_drafts`), configures indices, enables RLS, establishes access policies, and creates the `lead-photos` storage bucket.

### Step B: Configure Google OAuth Login
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Go to **APIs & Services > Credentials** and set up the OAuth Consent Screen.
4. Create an **OAuth 2.0 Client ID** (Web application):
   - **Authorized JavaScript origins**: `https://your-supabase-project-id.supabase.co`
   - **Authorized redirect URIs**: `https://your-supabase-project-id.supabase.co/auth/v1/callback`
5. Copy the generated **Client ID** and **Client Secret**.
6. In the Supabase Dashboard, go to **Authentication > Providers > Google**:
   - Enable the provider.
   - Enter your Google Client ID and Google Client Secret.
   - Save changes.

### Step C: Google Sheets Integration
1. In Google Cloud Console, go to **APIs & Services > Library**.
2. Search for and enable the **Google Sheets API**.
3. Go to **APIs & Services > Credentials**, click **Create Credentials**, and select **Service Account**.
4. Select the created Service Account, go to the **Keys** tab, click **Add Key > Create New Key** (JSON format). Download the JSON file.
5. Extract from JSON:
   - `client_email` -> `GOOGLE_SERVICE_ACCOUNT_EMAIL` env variable.
   - `private_key` -> `GOOGLE_PRIVATE_KEY` env variable.
6. Create a new Google Sheet. Copy the `ID` from the sheet's URL (e.g. `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`).
7. Share this Google Sheet with your service account email (`GOOGLE_SERVICE_ACCOUNT_EMAIL`) with **Editor** access.

---

## 3. Render Web Deployment

Render is used to host our Next.js web application.
1. Create a free account on [Render](https://render.com/).
2. Click **New +** and select **Blueprint**.
3. Connect your GitHub repository.
4. Select the repository and click **Deploy**.
5. During configuration, fill in the **Environment Variables** requested in the dashboard (refer to `.env.example`).
6. Once built, copy your live Web Service URL (e.g. `https://event-intelligence-hub.onrender.com`).

---

## 4. GitHub Actions (Automated News Sync)

We automate news syncing using GitHub Actions:
1. Open your repository on GitHub.
2. Navigate to **Settings > Secrets and variables > Actions**.
3. Create two new repository secrets:
   - `APP_URL`: Your Render deployed service URL (e.g., `https://event-intelligence-hub.onrender.com`).
   - `CRON_SECRET`: A secure random password that matches the `CRON_SECRET` configured in your Render environment variables.
4. The workflow in `.github/workflows/news-sync.yml` runs automatically every hour, triggering `/api/news/sync`.

---

## 5. Security & Rate Limiting Strategy

### Security Best Practices
- **Row Level Security (RLS)**: Enforced on all user-facing tables. Users can only query or write records matching their authenticated `user_id`.
- **Decoupled Admin Auth**: The `/api/news/sync` endpoint bypasses standard user RLS to sync global articles using `createAdminClient` only when authenticated with the `CRON_SECRET` token.
- **Environment Sanitation**: Secure credentials (like Google Private Keys and API Keys) are strictly server-side and never exposed to browser clients.

### Rate Limiting Strategy
1. **Supabase Built-in Limits**: Supabase APIs default to protective request limit headers to prevent DDOS.
2. **Gemini API Limits**:
   - `gemini-1.5-flash` has a free-tier rate limit of **15 RPM** (Requests Per Minute) and **1,000 RPD** (Requests Per Day).
   - Our sync endpoint limits RSS processing to the **top 3 items per feed** and uses sequential await calls instead of parallel requests to avoid exceeding the 15 RPM limit.
3. **Google Sheets API Limits**:
   - Free limits allow up to **300 requests per minute** per project. Appending a row on lead save operates well within these boundaries.

---

## 6. Error Handling Strategy

- **RSS Fetch Fault Tolerance**: If a target RSS site goes offline or times out, the parser logs the error and continues to the next feed, preventing the entire job from failing.
- **Gemini Fallback**: If Gemini fails to score or categorize an article due to rate limits or API outages, a default middle relevance score (50) and a truncated snippet summary are saved.
- **Google Sheets Fail-soft**: If Sheets API throws credentials/network errors, the transaction logs the error but still returns `success` to the user. This ensures a Sheets outage doesn't block local CRM database inserts.

---

## 7. Production Deployment Checklist

- [ ] Supabase schema.sql migrated and RLS active.
- [ ] Supabase storage bucket `lead-photos` created with public read permissions.
- [ ] Google OAuth Credentials configured in GCP Console and linked in Supabase Auth.
- [ ] Google Sheets API enabled and spreadsheet shared with the Service Account email.
- [ ] All environment variables added to the Render console.
- [ ] Render Web Service deployed and responding to requests.
- [ ] GitHub secrets (`APP_URL`, `CRON_SECRET`) configured on GitHub.
- [ ] Triggered GitHub Action manually to verify RSS syncing completes successfully.
