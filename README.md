# Greetty

Design animated, foldable greeting cards in 2D, preview them folding open in 3D, export them for print or video, and share them privately or via link.

> **New here?** Follow the complete step-by-step setup guide in **[SETUP.md](./SETUP.md)** (Neon Postgres schema, Clerk OAuth + usernames, webhooks, `.env`, and verification checklist).

## Current Status

**Phase 1 complete:** Project setup, Clerk authentication + verified webhook sync, Neon Postgres + Drizzle ORM schema, landing page, auth pages, dashboard CRUD, ownership-checked API routes, and Phase 1 shells for `/editor/[cardId]`, `/templates`, `/shared`, and `/profile`.

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, Cache Components, React Compiler) + TypeScript
- **UI:** Tailwind CSS `4.3.3`, Radix UI / shadcn-style components, Lucide icons, Framer Motion (`motion`), Sonner
- **Auth:** Clerk (`@clerk/nextjs@7.15.3` — Google, Facebook, GitHub, email + password, usernames, `verifyWebhook`)
- **Database:** Neon Postgres + Drizzle ORM (`drizzle-orm@0.45.4`, `@neondatabase/serverless`)
- **Validation:** Zod (`zod@4.6.7`)

## Quick Start

1. Run [`sql/schema.sql`](./sql/schema.sql) once in the **Neon SQL Editor**.
2. Fill in `.env` using [`.env.example`](./.env.example) as a reference (details in [SETUP.md](./SETUP.md)).
3. Install dependencies and start the dev server:

```powershell
cd D:\Greetty\greetty
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `bun dev` | Start development server |
| `bun run build` | Build for production |
| `bun run start` | Run production server |
| `bun run lint` | Run ESLint |
| `bunx tsc --noEmit` | Run TypeScript typecheck |
| `bun run --bun next typegen` | Regenerate Next.js route types |

## Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page with interactive folding card preview |
| `/sign-in`, `/sign-up` | Public | Clerk sign-in and sign-up |
| `/dashboard` | Auth required | Cards library with search, filters, create, rename, duplicate, delete |
| `/editor/[cardId]` | Owner only | Card studio shell & page strip (2D editor arrives in Phase 2) |
| `/templates` | Public | Template category showcase (Phase 7) |
| `/shared` | Auth required | Cards shared with you (Phase 6) |
| `/profile` | Auth required | Clerk profile, username, avatar & connected accounts |
| `/api/webhooks/clerk` | Webhook (verified) | Syncs Clerk `user.created`, `user.updated`, `user.deleted` |
| `/api/cards` | Auth required | `GET` list, `POST` create |
| `/api/cards/[cardId]` | Owner only | `GET`, `PATCH`, `DELETE` |
