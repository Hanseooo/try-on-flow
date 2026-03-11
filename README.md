# TryOnFlow

Virtual clothing try-on powered by Gemini 2.5 Flash Image. Upload a photo of yourself and a clothing item, then see how it looks on you in a single generation flow.

---

## Stack

- **Framework:** Next.js 15 (App Router)
- **Auth:** Clerk
- **Database:** Turso + Drizzle ORM
- **Storage:** Vercel Blob
- **AI:** Gemini 2.5 Flash Image (Google AI SDK)
- **Styling:** Tailwind CSS + shadcn/ui + next-themes
- **Deploy:** Vercel

---

## Getting Started

### Prerequisites

- Node.js 20+
- A [Clerk](https://clerk.com) account (free)
- A [Turso](https://turso.tech) account (free)
- A [Vercel](https://vercel.com) account (free) with Blob enabled
- A [Google AI Studio](https://aistudio.google.com) API key (free)

### Installation

```bash
git clone https://github.com/yourusername/tryonflow
cd tryonflow
npm install
```

### Environment Variables

Copy `.env.example` to `.env.local` and fill in all values. See `ENV.md` for full reference.

```bash
cp .env.example .env.local
```

### Database Setup

```bash
# Install Turso CLI
brew install tursodatabase/tap/turso   # macOS
# or: curl -sSfL https://get.tur.so/install.sh | bash

# Login
turso auth login

# Create database
turso db create tryonflow

# Get credentials
turso db show tryonflow --url
turso db tokens create tryonflow

# Add to .env.local:
# TURSO_DATABASE_URL=...
# TURSO_AUTH_TOKEN=...

# Run migrations
npx drizzle-kit migrate
```

### Clerk Setup

1. Create app at [clerk.com](https://clerk.com)
2. Enable Google OAuth in Clerk dashboard
3. Add webhook endpoint: `https://yourdomain.com/api/webhooks/clerk`
4. Subscribe to `user.created` and `user.deleted` events
5. Copy keys to `.env.local`

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Docs

| Document | Description |
|---|---|
| [SPEC.md](./docs/SPEC.md) | Full feature specification |
| [ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System design and data flows |
| [TECH_STACK.md](./docs/TECH_STACK.md) | Stack decisions and rationale |
| [DATABASE.md](./docs/DATABASE.md) | Schema, queries, migrations |
| [USER_FLOW.md](./docs/USER_FLOW.md) | User flows and wireframes |
| [EDGE_CASES.md](./docs/EDGE_CASES.md) | Limits and error handling |
| [ROADMAP.md](./docs/ROADMAP.md) | v1 scope and future plans |

---

## Key Limits (Free Tier)

| Resource | Limit |
|---|---|
| Try-ons | 10 per user per day |
| Wardrobe items | 20 per user |
| Try-on history | 50 per user |
| Image upload size | 5MB |

---

## Scripts

```bash
npm run dev          # start dev server
npm run build        # production build
npm run lint         # eslint
npx drizzle-kit generate   # generate migration from schema changes
npx drizzle-kit migrate    # apply migrations
npx drizzle-kit studio     # open Drizzle Studio (DB GUI)
```
