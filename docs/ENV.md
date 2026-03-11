# ENV.md — TryOnFlow Environment Variables

Copy `.env.example` to `.env.local` for local development. Variables marked **required** are needed for their corresponding feature areas.

---

## Full Reference

### Clerk — Authentication

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk publishable key (safe to expose to client) |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key (server-side only) |
| `CLERK_WEBHOOK_SECRET` | ✅ | Signing secret for verifying Clerk webhook payloads |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | ✅ | Set to `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | ✅ | Set to `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | ✅ | Set to `/dashboard` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | ✅ | Set to `/onboarding` |

### Turso — Database

| Variable | Required | Description |
|---|---|---|
| `TURSO_DATABASE_URL` | Optional (local fallback) | Turso DB URL, format: `libsql://your-db.turso.io` |
| `TURSO_AUTH_TOKEN` | Optional (local fallback) | Turso auth token from `turso db tokens create <dbname>` |

If both Turso vars are missing, the app and Drizzle commands use local SQLite at `tryonflow.local.db`.

### Vercel Blob — Storage

| Variable | Required | Description |
|---|---|---|
| `BLOB_READ_WRITE_TOKEN` | ✅ | Auto-populated by Vercel when Blob is enabled on the project. Set manually for local dev from Vercel dashboard → Storage → Blob → Tokens |

### Google AI — Gemini

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_AI_API_KEY` | ✅ | API key from [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `GEMINI_VALIDATION_MODEL` | Optional | Gemini model for image validation. Default: `gemini-2.5-flash` |
| `GEMINI_TRYON_MODEL` | Optional | Gemini model for try-on generation. Default: `gemini-2.0-flash-preview-image-generation` |

### App Config

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | ✅ | Full URL of the app, e.g. `https://tryonflow.vercel.app` or `http://localhost:3000` |

---

## .env.example

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding

# Database mode
# - For Turso: set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN
# - For local fallback: leave both unset and SQLite file `tryonflow.local.db` will be used
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=

# Vercel Blob
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_...

# Google AI (Gemini)
GOOGLE_AI_API_KEY=AIza...
GEMINI_VALIDATION_MODEL=gemini-2.5-flash
GEMINI_TRYON_MODEL=gemini-2.0-flash-preview-image-generation

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Notes

- `NEXT_PUBLIC_*` variables are exposed to the browser. Never put secrets in these.
- Local fallback DB is for development convenience; use Turso in shared/staging/production environments.
- `BLOB_READ_WRITE_TOKEN` is automatically injected by Vercel in production when Blob storage is connected to your project. You only need to set it manually in `.env.local` for local development.
- Never commit `.env.local` to version control. It is already in `.gitignore` by default in Next.js projects.
- Rotate `CLERK_WEBHOOK_SECRET` if you ever suspect it was exposed.
