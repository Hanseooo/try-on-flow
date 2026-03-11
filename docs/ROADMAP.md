# ROADMAP.md — TryOnFlow

---

## v1 — Hobby Launch

Everything in v1 is free-tier, single-avatar, and focused on the core try-on experience.

### Phase 1 — Foundation
- [ ] Next.js 15 scaffold with Tailwind, shadcn/ui, next-themes
- [ ] Clerk auth (email + Google OAuth)
- [ ] Clerk webhook → sync user to Turso
- [ ] Turso + Drizzle setup, full schema migration
- [ ] Middleware: auth guard + onboarding redirect

### Phase 2 — Core Pages
- [ ] Landing page (hero, how it works, mode comparison, categories, footer)
- [ ] Onboarding flow (3 steps: units, measurements, profile photo)
- [ ] Profile page (edit avatar, measurements, danger zone)

### Phase 3 — Try-On Engine
- [ ] Vercel Blob upload helpers
- [ ] Gemini validation endpoint (`/api/validate`)
- [ ] Gemini try-on API (`/api/tryon/quick`)
- [ ] Gemini fit-analysis contract + fallback handling

### Phase 4 — Try-On UI
- [ ] Try-on wizard (3 steps with step indicator)
- [ ] Image upload zone component (drag & drop + click)
- [ ] Review & submit step with usage counter
- [ ] Single loading state for generation
- [ ] Results page (side-by-side, fit analysis, action buttons)

### Phase 5 — Supporting Features
- [ ] Dashboard with try-on history grid
- [ ] Wardrobe page (grid, filter by category, edit, delete)
- [ ] Daily usage tracking (daily_usage table + counter UI)
- [ ] Save to wardrobe from results page

### Phase 6 — Polish
- [ ] Empty states (dashboard, wardrobe)
- [ ] Error boundaries and fallback UI
- [ ] Toast notification system
- [ ] Mobile responsiveness pass
- [ ] Double-submit protection
- [ ] beforeunload warning during generation

---

## v1.1 — Quality of Life

Small improvements after v1 ships and is being used.

- [ ] Image resize before upload (max 2048px) — reduces Blob usage and speeds up AI calls
- [ ] Retry button on failed jobs directly from dashboard card
- [ ] "Try Again" pre-fills wizard with same images
- [ ] Onboarding progress saved per step (resume if navigated away)
- [ ] Shareable result links with public view (no login required for shared URL)
- [ ] Copy result image to clipboard
- [ ] Better mobile wizard UX (bottom-sheet steps on small screens)

---

## v2 — Multi-Avatar & Wardrobe Expansion

- [ ] Multiple avatars per user (unlock the schema already designed for it)
  - Create, name, and switch between avatars
  - Avatar picker in wizard Step 1
  - Wardrobe shared across avatars or per-avatar (TBD)
- [ ] Outfit builder — combine top + bottom in one try-on
- [ ] Wardrobe tags and search
- [ ] Try-on result comparison view (compare two results side by side)
- [ ] Bulk delete from wardrobe and history

---

## v3 — Enhanced AI

- [ ] Evaluate Gemini 3 Pro Image (Nano Banana Pro) for quality upgrades
- [ ] Evaluate dedicated VTON model only if Gemini quality is insufficient
- [ ] AI-generated outfit suggestions based on wardrobe items
- [ ] Fit history trends ("this brand runs small for your measurements")
- [ ] Size recommendation engine using past try-on data

---

## v4 — Social & Discovery (if project grows)

- [ ] Public profile with shared wardrobe
- [ ] Outfit collections (curated lists of try-ons)
- [ ] Follow other users
- [ ] Trending items feed
- [ ] Direct link to buy item (affiliate or manual)

---

## Non-Goals (explicitly out of scope)

These will not be built unless the project fundamentally changes direction:

- Real-time video try-on (requires on-device ML or expensive GPU infrastructure)
- E-commerce integration / checkout
- Mobile native app (web-first only)
- Admin dashboard / moderation tools
- Multi-language / i18n
- Paid tiers or billing

---

## Technical Debt to Track

| Item | Notes |
|---|---|
| Vercel Blob cleanup | No auto-expiry — need a cron job or manual pass for soft-deleted job images after 30 days |
| Gemini output consistency | Add retries and quality checks for occasional malformed outputs |
| Turso row cleanup | Soft-deleted jobs accumulate — periodic hard-delete of rows older than 60 days |
| Gemini model upgrades | Pin model version strings; upgrade intentionally, not automatically |
| Rate limit accuracy | `daily_usage` counts are incremented before job completes — failed jobs still consume quota in v1 |
