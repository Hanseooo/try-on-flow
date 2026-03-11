# ARCHITECTURE.md — TryOnFlow System Design

## Overview

TryOnFlow is a Next.js App Router application deployed on Vercel. It follows a server-centric architecture where sensitive API keys never reach the client. In v1, try-on generation uses a single Gemini pipeline for both composite rendering and fit analysis.

---

## System Diagram

```
┌───────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                      │
│                                                               │
│   Next.js App Router (RSC + Client Components)               │
│   Tailwind CSS + shadcn/ui + next-themes                     │
└───────────────────────────┬───────────────────────────────────┘
                            │ HTTPS
                            ▼
┌───────────────────────────────────────────────────────────────┐
│                 VERCEL (Next.js API Routes)                  │
│                                                               │
│  /api/validate          → Gemini image validation            │
│  /api/tryon/quick       → Gemini composite + analysis        │
│  /api/wardrobe          → CRUD clothing items                │
│  /api/webhooks/clerk    → Sync user data                     │
└───────┬──────────────────────┬──────────────────────┬────────┘
        │                      │                      │
        ▼                      ▼                      ▼
   ┌────────┐            ┌──────────┐         ┌──────────────┐
   │ Clerk  │            │ Turso /  │         │ Google AI    │
   │ Auth   │            │ SQLite   │         │ Gemini 2.5   │
   └────────┘            │ +Drizzle │         │ Flash Image  │
                         └──────────┘         └──────────────┘
                               │
                               ▼
                         ┌──────────┐
                         │ Vercel   │
                         │ Blob     │
                         └──────────┘
```

---

## Execution Model

### Try-On Generation — Synchronous

The API route awaits Gemini directly and returns the generated image plus fit analysis.

```
Client → POST /api/tryon/quick
           │
           ├── Reuse validated image URLs when available
           ├── Upload local files to Vercel Blob only once
           ├── Call Gemini 2.5 Flash Image (await)
           ├── Save job to Turso/SQLite (status: done)
           └── Return { resultImageUrl, fitAnalysis }
                │
Client ← renders result
```

---

## Authentication & Authorization

Clerk handles authentication. Route protection and onboarding redirects are enforced by middleware/proxy.

```
Every request to /dashboard, /tryon/*, /wardrobe, /profile:
  ├── No Clerk session → redirect /sign-in
  ├── Session exists, onboarding_complete = false → redirect /onboarding
  └── Session exists, onboarding_complete = true → allow

/onboarding:
  ├── No session → redirect /sign-in
  └── onboarding_complete = true → redirect /dashboard

API routes (/api/*):
  └── session required server-side

Result page (/tryon/[jobId]):
  └── verify job.user_id === current user
```

---

## Data Flow — Image Lifecycle

```
1. User selects/uploads image
2. Client checks file type, size, dimensions
3. API receives FormData
4. Shared server preflight validates MIME, size, and min dimensions
5. Server either reuses validated URL or uploads to Vercel Blob
6. URL passed to Gemini
6. Gemini returns generated result and fit analysis
7. Result persisted in try_on_jobs
8. Client renders result from Blob URL
```

Retention:
- Jobs are soft-deleted after retention window (`deleted_at`)
- Blob files are cleaned up in maintenance tasks

---

## Directory Structure

```
tryonflow/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (protected)/
│   │   ├── api/
│   │   │   ├── tryon/quick/route.ts
│   │   │   ├── validate/route.ts
│   │   │   ├── wardrobe/route.ts
│   │   │   └── webhooks/clerk/route.ts
│   ├── components/
│   ├── lib/
│   │   ├── db/
│   │   ├── blob.ts
│   │   └── gemini.ts
│   ├── hooks/
│   └── types/
├── drizzle/
└── docs/
```

---

## Environment Variables

See `ENV.md` for full reference. Core areas:

- `CLERK_*` — authentication
- `TURSO_*` — database credentials (optional in local fallback mode)
- `BLOB_READ_WRITE_TOKEN` — Vercel Blob
- `GOOGLE_AI_API_KEY` — Gemini generation/validation

---

## Key Constraints

| Constraint | Impact |
|---|---|
| Gemini free tier limits | daily per-user quotas and retry handling required |
| Model output variance | validation and user-safe fallbacks required |
| Turso/SQLite dual mode | local fallback must stay schema-compatible |
| Vercel Blob free tier | periodic cleanup needed |
