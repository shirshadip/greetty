# Greetty Setup Guide (Phase 1)

This guide walks you through everything needed to connect **Neon Postgres**, **Clerk Auth + Webhooks**, and run **Greetty** locally.

> **Important:** All commands run inside `D:\Greetty\greetty` (where `package.json` lives).

---

## Prerequisites

- **Bun** `1.4+` (already configured as `packageManager`) and **Node.js** `20.9+`
- A free [Neon](https://console.neon.tech/) account (Postgres database)
- A free [Clerk](https://dashboard.clerk.com/) account (Authentication + Webhooks)
- *(Optional for local webhook testing)* A tunnel tool such as [ngrok](https://ngrok.com/) or [Cloudflare Tunnel (`cloudflared`)](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)

---

## Step 1 — Install dependencies

If you haven't already installed packages (or after pulling changes):

```powershell
cd D:\Greetty\greetty
bun install
```

---

## Step 2 — Set up Neon Postgres

1. Open the [Neon Console](https://console.neon.tech/) and click **Create project**.
   - Choose a name (e.g., `greetty`) and the region closest to you.
2. In the left sidebar, open **SQL Editor**.
3. Copy the entire contents of [`sql/schema.sql`](./sql/schema.sql) and paste it into the SQL Editor.
4. Click **Run**.
   - Verify the query succeeds and creates:
     - Extension: `pg_trgm`
     - Enums: `fold_type`, `page_role`
     - Tables: `users`, `cards`, `pages`, `assets`, `templates`, `card_shares`, `likes`, `comments`
     - Triggers: `cards_updated`, `pages_updated`
5. Go to **Dashboard → Connect** (or **Connection Details**):
   - Select **Pooled connection** (recommended for Next.js serverless routes).
   - Copy the connection string. It looks like:
     ```text
     postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/<dbname>?sslmode=require
     ```
   - Make sure `?sslmode=require` is included at the end.

> **Warning — do NOT run `drizzle-kit push`:**  
> Keep [`sql/schema.sql`](./sql/schema.sql) as your DDL source of truth. `src/db/schema.ts` mirrors the tables for TypeScript queries, but Drizzle does not emit `DEFERRABLE INITIALLY DEFERRED` on `UNIQUE (card_id, position)` in the `pages` table (which matters for reordering pages cleanly in Phase 3).

---

## Step 3 — Set up Clerk Authentication

1. Go to the [Clerk Dashboard](https://dashboard.clerk.com/) and click **Create application**.
   - Name it `Greetty`.
2. Open **Configure → Sign-up & sign-in** (or **User & Authentication**):
   - Under **Identifiers**, enable:
     - **Email address** (with password sign-in enabled)
     - **Username** (required or enabled — Greetty uses usernames so people can find and share cards without exposing email addresses)
   - Click **Save**.
3. Open **Configure → Social Connections**:
   - Enable **Google**, **GitHub**, and **Facebook**.
   - In **development**, Clerk's shared test credentials let you toggle Google/GitHub/Facebook quickly (note: depending on Clerk's current policy, Facebook or production deployments require your own Meta Developer App **App ID** and **App Secret** with Clerk's shown redirect URI).
   - For **production**, create custom OAuth credentials in Google Cloud Console, GitHub Developer Settings, and Meta for Developers, and add the callback URI Clerk displays.
   - Click **Save** for each provider.
4. Open **Configure → API Keys**:
   - Copy both:
     - **Publishable key** (`pk_test_...`)
     - **Secret key** (`sk_test_...`)

---

## Step 4 — Configure environment variables (`.env`)

Open `D:\Greetty\greetty\.env` (or copy [`.env.example`](./.env.example) to `.env.local`) and fill in your real values:

| Variable | Required | Where to get it | Example / Default |
| --- | :---: | --- | --- |
| `DATABASE_URL` | Yes | Neon Console → Connect (pooled) | `postgresql://user:pass@host/db?sslmode=require` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk Dashboard → API Keys | `pk_test_...` |
| `CLERK_SECRET_KEY` | Yes | Clerk Dashboard → API Keys | `sk_test_...` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Fixed route | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Fixed route | `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Yes | Fixed route | `/dashboard` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Yes | Fixed route | `/dashboard` |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Yes (for webhook sync) | Clerk Dashboard → Webhooks → Signing Secret | `whsec_...` |

> **Security note:** `.env` and `.env.local` are ignored by `.gitignore`. Never commit real keys or paste `CLERK_SECRET_KEY` / `DATABASE_URL` into client components or screenshots.

> **Important:** In Next.js, `.env.local` overrides `.env` if both exist. Stick to one file (`.env` is already created in this project with all 8 key names) and restart `bun dev` after editing any env var.

---

## Step 5 — Set up the Clerk Webhook (user sync)

Greetty keeps a minimal user profile (`id`, `username`, `display_name`, `avatar_url` — **never email**) in Neon's `users` table via the verified endpoint:

```text
POST /api/webhooks/clerk
```

### Option A — Local development (with a tunnel)

1. Start Greetty locally (Step 6 below) on port `3000`.
2. In a second terminal, expose port `3000` over HTTPS using **either**:
   - **ngrok**:
     ```powershell
     ngrok http 3000
     ```
   - **Cloudflare Tunnel**:
     ```powershell
     cloudflared tunnel --url http://localhost:3000
     ```
3. Copy the generated `https://...` URL.
4. In Clerk Dashboard, go to **Webhooks → Add Endpoint**:
   - **Endpoint URL:** `https://<your-tunnel-domain>/api/webhooks/clerk`
   - **Subscribe to events:**
     - `user.created`
     - `user.updated`
     - `user.deleted`
   - Click **Create**.
5. On the new endpoint page, reveal and copy **Signing Secret** (`whsec_...`).
6. Paste it into `.env` as `CLERK_WEBHOOK_SIGNING_SECRET="whsec_..."` and restart `bun dev`.

> **Good to know:** Even before you configure a tunnel for local dev, Greetty calls `ensureUserSynced()` on the server when a signed-in user visits `/dashboard` or creates a card, so you can test Phase 1 right away. Still set up the webhook so profile updates and user deletions sync automatically (and always configure it in production).

### Option B — Production deployment

1. Deploy Greetty to your HTTPS host (e.g., Vercel) with the same 8 environment variables set.
2. In Clerk Dashboard → **Webhooks → Add Endpoint**, set:
   - `https://<your-production-domain>/api/webhooks/clerk`
   - Subscribe to `user.created`, `user.updated`, `user.deleted`.
3. Add the production `whsec_...` value as `CLERK_WEBHOOK_SIGNING_SECRET` in your host's environment settings and redeploy.

---

## Step 6 — Run the app

```powershell
cd D:\Greetty\greetty
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

### Useful verification commands

```powershell
# Generate Next.js route types
bun run --bun next typegen

# TypeScript check
bunx tsc --noEmit

# ESLint
bun run lint

# Production build
bun run build
```

---

## Step 7 — Phase 1 Verification Checklist

Walk through these checks to confirm everything works end-to-end:

- [ ] **Landing page (`/`)**: Loads with no errors; clicking the sample birthday card folds and unfolds it.
- [ ] **Auth guard**: Visiting `/dashboard`, `/shared`, or `/profile` while signed out redirects to `/sign-in`. Requesting `GET http://localhost:3000/api/cards` while signed out returns `401 Unauthorized`.
- [ ] **Sign up (`/sign-up`)**: Create a new user with email + password (and choose a username). Confirm you land on `/dashboard`.
- [ ] **Clerk → Neon user sync**: In Neon Console → **Tables → `users`**, verify a row exists with your Clerk `user_...` ID and username (and no email column).
- [ ] **Webhook test (if tunnel configured)**: Update your name or avatar in `/profile`, then check Neon's `users` table and Clerk Dashboard → **Webhooks → Message Attempts** for `200 OK`.
- [ ] **Create card**: On `/dashboard`, click **New card**, test a fold type (`single`, `bifold`, `trifold`, `gatefold`, `accordion`), size preset, orientation toggle, and custom mm. Verify it opens `/editor/<cardId>` with the expected panel count in the bottom strip.
- [ ] **Neon persistence**: In Neon Console, confirm new rows exist in both `cards` (`is_public = false`) and `pages`.
- [ ] **Dashboard actions**: Test search, fold filter chips, sorting, **Rename**, **Duplicate** (always private), and **Delete**.
- [ ] **Ownership check**: Confirm a second test user cannot open or `PATCH`/`DELETE` the first user's card ID (returns 404).
- [ ] **Placeholder routes**: Confirm `/templates` and `/shared` load cleanly.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Banner says **"Finish setting up Clerk & Neon"** or **"Clerk keys required"** | One or more keys in `.env` are empty or still have placeholder values (`pk_test_...`, `sk_test_...`). Update `.env` and restart `bun dev`. |
| Banner says **"Connect Neon Postgres to start saving cards"** | `DATABASE_URL` is missing or still contains `USER:PASSWORD@HOST`. Paste your real Neon pooled connection string into `.env` and restart. |
| **"Failed to query Neon Postgres"** | Make sure you ran [`sql/schema.sql`](./sql/schema.sql) in Neon's SQL Editor and that your connection string includes `?sslmode=require`. |
| Webhook returns **`400 Invalid webhook signature`** | Verify `CLERK_WEBHOOK_SIGNING_SECRET` matches the exact endpoint's `whsec_...` value (not your API secret key) and restart the server. |
| Sign-in redirects loop or fail to settle cookies | Confirm `src/proxy.ts` exists and there is **no** legacy `middleware.ts` file (Next.js 16 uses `proxy.ts`). Verify your `.env` URL paths match `/sign-in`, `/sign-up`, and `/dashboard`. |
| Facebook/Google/GitHub login button missing | Enable the provider under Clerk Dashboard → **Configure → Social Connections** and click **Save**. |
| `next build` fails with cached Turbopack IPC error | Delete the `.next` folder (`Remove-Item -Recurse -Force .next`) and re-run `bun run build`. |
| Clerk user row has `creator_...` instead of chosen username | Enable **Username** as a required/enabled identifier in Clerk Dashboard → **Configure → Sign-up & sign-in**. Updating your username on `/profile` will sync it. |

---

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| **1** | Setup, Clerk auth + webhook sync, Neon/Drizzle schema, dashboard | **Done** |
| **2** | 2D `react-konva` editor (shapes, text, colours, layers, undo/redo, autosave) | Next |
| **3** | Multiple pages management, fold types, Three.js 3D folding preview | Planned |
| **4** | Animations and decorations (stickers, frames, confetti, uploads) | Planned |
| **5** | Export (PNG/JPG zip, print-ready PDF with fold lines, WebM/MP4 video) | Planned |
| **6** | Sharing (`/c/[shareSlug]`, user search, Shared with me), likes, comments | Planned |
| **7** | Templates seed & gallery, mobile polish, final QA | Planned |
