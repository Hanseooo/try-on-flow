# TECH_STACK.md — TryOnFlow Stack Decisions & Rationale

## Guiding Principles

- Free tier only — no services that pause or charge at hobby scale
- Minimal services — no tool added without a clear reason
- Next.js-native where possible — prefer the ecosystem
- No over-engineering — complexity added only when needed

---

## Stack at a Glance

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15 |
| Language | TypeScript | 5 |
| Styling | Tailwind CSS | 3 |
| Components | shadcn/ui | latest |
| Theming | next-themes | latest |
| Auth | Clerk | latest |
| Database | Turso (SQLite edge) | latest |
| ORM | Drizzle | latest |
| Storage | Vercel Blob | latest |
| AI Generation | Gemini 2.5 Flash Image | via Google AI SDK |
| Deployment | Vercel | free hobby tier |

---

## Decision Log

### Framework — Next.js 15 (App Router)

**Why:** App Router enables React Server Components for data-heavy pages (dashboard, wardrobe) without client-side waterfalls. API routes live in the same repo. Vercel deployment is zero-config. The community and ecosystem are the largest in the Next.js space.

**Alternatives considered:**
- Remix — good but smaller ecosystem, less AI tooling in our current stack
- SvelteKit — faster runtime but TypeScript DX and component ecosystem less mature for this use case

---

### Auth — Clerk

**Why:** Clerk provides a complete auth solution (UI components, session management, webhooks, social OAuth) with minimal setup for Next.js. Free tier supports 10,000 MAU and never pauses projects. The webhook system makes syncing user data to Turso straightforward.

**Alternatives considered:**
- NextAuth.js (Auth.js) — more config, requires more custom UI, but is free and self-managed
- Supabase Auth — eliminated because Supabase pauses free-tier projects after inactivity, which is unacceptable for a hobby project

---

### Database — Turso + Drizzle ORM

**Why Turso:** SQLite at the edge. Free tier gives 500 databases and 1 billion row reads per month — far more than needed. Critically, it **never pauses**. Latency is low because it replicates close to Vercel edge regions.

**Why Drizzle:** Lightweight, TypeScript-first ORM with excellent Turso support. Schema is defined in code, migrations are straightforward. No heavy runtime dependency.

**Alternatives considered:**
- Supabase — eliminated due to free-tier pausing
- PlanetScale — MySQL-compatible, good free tier, but Turso's SQLite is simpler and Drizzle support is excellent
- Prisma — heavier, slower cold starts on serverless, less ideal for edge SQLite
- MongoDB Atlas — NoSQL is fine for this schema but adds unnecessary flexibility; relational fits our data model better

**Why not NoSQL:** Our data is naturally relational — users have avatars, avatars are used in jobs, jobs reference clothing items. A relational model with foreign keys gives referential integrity without extra application logic.

---

### Storage — Vercel Blob

**Why:** Same ecosystem as the deployment target. Zero additional accounts or API keys beyond Vercel. Free tier provides 5GB storage. URLs are stable HTTPS links that work directly with Gemini image inputs.

**Alternatives considered:**
- Cloudinary — excellent image CDN with transformations, but overkill for this use case; we don't need on-the-fly image resizing
- AWS S3 — requires AWS account, IAM setup, more configuration than needed
- Uploadthing — good DX but another service to manage

---

### AI Generation — Gemini 2.5 Flash Image

**Why:** The only free-tier model that accepts image input and can both generate a composite image and return structured fit analysis in a single API call. 15 RPM and 1M tokens/day on the free tier is sufficient for a hobby project with per-user daily limits.

**Why not Gemini 3 Pro Image (Nano Banana Pro) in v1:** Higher quality and consistency, but slower and more expensive. For v1 where speed and reliability are the priorities, Flash is the right choice. Pro can be introduced after launch if quality complaints justify it.

**Limitations acknowledged:**
- May drift on logos and fine garment details
- Face rendering can be inconsistent across runs
- Not purpose-built for virtual try-on (general image generation model)

---

**Why not LangChain:** We are making direct AI API calls. LangChain would add bundle weight, abstraction overhead, and another dependency to maintain — with little benefit at current scale.

---

### Styling — Tailwind CSS + shadcn/ui

**Why Tailwind:** Utility-first CSS with excellent Next.js integration. No runtime CSS-in-JS overhead. `darkMode: 'class'` works seamlessly with next-themes.

**Why shadcn/ui:** Not a component library dependency — it copies components directly into the codebase, making them fully customizable. Includes accessible, well-designed components (dialogs, cards, forms, toasts) that match our design needs exactly.

**Why next-themes:** The standard solution for system-default theming in Next.js. Handles SSR flash prevention, OS preference detection, and manual override with minimal setup.

---

### Deployment — Vercel

**Why:** Zero-config deployment for Next.js. Free hobby tier is generous. Vercel Blob is a native integration. Core runtime constraints are manageable for a synchronous Gemini-based flow.

---

## What Was Explicitly Excluded

| Tool | Reason excluded |
|---|---|
| LangChain | Overkill for 2 direct API calls |
| Supabase | Pauses free tier projects |
| Prisma | Heavier than Drizzle, worse edge/serverless performance |
| Cloudinary | More than needed for simple blob storage |
| Redis / Upstash | Not needed — polling state lives in Turso |
| tRPC | Adds complexity, REST API routes are sufficient |
| React Query | usePollJobStatus is a simple custom hook; full library not needed |
