# TryOnFlow v1 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver the v1 hobby launch described in `docs/SPEC.md` with production-ready auth, onboarding, try-on flows, results, wardrobe, dashboard, and profile.

**Architecture:** Build a server-centric Next.js App Router app with protected route groups, Clerk auth, Turso/Drizzle persistence, Vercel Blob storage, and a single Gemini generation pipeline. Keep sensitive keys server-only and enforce ownership checks in all protected APIs.

**Tech Stack:** Next.js App Router, TypeScript, Clerk, Turso + Drizzle, Vercel Blob, Gemini API, Tailwind.

---

## Phase 0 - Project Baseline (Current Repo to Product Scaffold)

### Task 0.1: Create route groups and app shell
- **Files:** create `src/app/(auth)/`, `src/app/(protected)/`, route pages and shared layout wrappers.
- **Output:** navigation structure aligned with `docs/USER_FLOW.md` and `docs/ARCHITECTURE.md`.
- **Verify:** `pnpm lint`.

### Task 0.2: Add foundational folders
- **Files:** create `src/components/`, `src/lib/`, `src/hooks/`, `src/types/`.
- **Output:** clean separation between UI, services, hooks, and types.
- **Verify:** `npx tsc --noEmit`.

### Task 0.3: Add shared constants/types
- **Files:** `src/types/index.ts`, `src/lib/constants.ts`.
- **Output:** mode enums, category enums, quota constants, job status types.
- **Verify:** `pnpm lint` + `npx tsc --noEmit`.

## Phase 1 - Auth, Middleware, and User Sync

### Task 1.1: Integrate Clerk provider and auth pages
- **Files:** `src/app/layout.tsx`, `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`, `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`.
- **Output:** sign-in and sign-up routes per `SPEC.md` section 1.

### Task 1.2: Add middleware route protection
- **Files:** `src/middleware.ts`.
- **Output:** redirect unauthenticated users; enforce onboarding redirect logic.

### Task 1.3: Implement Clerk webhook route
- **Files:** `src/app/api/webhooks/clerk/route.ts`.
- **Output:** `user.created` inserts user, `user.deleted` triggers cascade cleanup.

### Task 1.4: Add user data access layer
- **Files:** `src/lib/db/queries/users.ts`.
- **Output:** reusable methods for user lookup by Clerk ID and onboarding status updates.
- **Phase verify:** `pnpm lint && npx tsc --noEmit`.

## Phase 2 - Database and Persistence Layer

### Task 2.1: Implement Drizzle schema
- **Files:** `src/lib/db/schema.ts`.
- **Output:** tables and relationships defined in `docs/DATABASE.md`.

### Task 2.2: Add DB client and env validation
- **Files:** `src/lib/db/index.ts`, `src/lib/env.ts`.
- **Output:** typed env access and Turso client bootstrap.

### Task 2.3: Generate and apply migration
- **Files:** `drizzle/migrations/*`.
- **Output:** initial migration matching schema.
- **Verify:** `npx drizzle-kit generate`, `npx drizzle-kit migrate`.

### Task 2.4: Create repository modules
- **Files:** `src/lib/db/queries/{avatars,wardrobe,tryon,daily-usage}.ts`.
- **Output:** CRUD and quota query helpers.
- **Phase verify:** `pnpm lint && npx tsc --noEmit`.

## Phase 3 - Onboarding and Profile (User Data Capture)

### Task 3.1: Build onboarding stepper shell
- **Files:** `src/app/(protected)/onboarding/page.tsx`, `src/components/onboarding/OnboardingStepper.tsx`.
- **Output:** 3-step flow with progress indicator.

### Task 3.2: Build units and measurements steps
- **Files:** `src/components/onboarding/UnitsStep.tsx`, `src/components/onboarding/MeasurementsStep.tsx`.
- **Output:** required/optional fields, skip behavior per spec.

### Task 3.3: Build avatar upload step
- **Files:** `src/components/onboarding/AvatarStep.tsx`, `src/lib/blob.ts`.
- **Output:** upload to Blob, save avatar URL, skippable flow.

### Task 3.4: Implement onboarding completion endpoint
- **Files:** `src/app/api/onboarding/complete/route.ts`.
- **Output:** update `onboarding_complete`, set default avatar.

### Task 3.5: Build profile edit page
- **Files:** `src/app/(protected)/profile/page.tsx`, `src/app/api/profile/route.ts`.
- **Output:** editable avatar + measurements + unit conversion handling.
- **Phase verify:** `pnpm lint && npx tsc --noEmit && pnpm build`.

## Phase 4 - Try-On APIs and AI Pipelines

### Task 4.1: Create image validation endpoint
- **Files:** `src/app/api/validate/route.ts`, `src/lib/gemini.ts`.
- **Output:** person/clothing validation with errors mapped from `docs/EDGE_CASES.md`.

### Task 4.2: Implement quick mode endpoint
- **Files:** `src/app/api/tryon/quick/route.ts`.
- **Output:** upload both images, run Gemini composite+analysis, persist `done` job.

### Task 4.3: Add quota guard logic
- **Files:** `src/lib/db/queries/daily-usage.ts`, try-on route handlers.
- **Output:** enforce single daily try-on limit with consistent error shape.
- **Phase verify:** `pnpm lint && npx tsc --noEmit`.

## Phase 5 - Try-On Wizard and Results UX

### Task 5.1: Build wizard route and state machine
- **Files:** `src/app/(protected)/tryon/page.tsx`, `src/hooks/useTryonWizard.ts`.
- **Output:** step transitions and validation gating.

### Task 5.2: Build Step 1 photo selection
- **Files:** `src/components/tryon/WizardStep1Photo.tsx`.
- **Output:** upload or use avatar, inline validation feedback.

### Task 5.3: Build Step 2 clothing selection
- **Files:** `src/components/tryon/WizardStep2Clothing.tsx`.
- **Output:** upload/url/wardrobe options + optional metadata fields.

### Task 5.4: Build Step 3 mode selection
- **Files:** `src/components/tryon/WizardStep3Review.tsx`.
- **Output:** review/submit UI with usage counters and limit-disabled behavior.

### Task 5.5: Build loading states and retry UI
- **Files:** `src/components/tryon/LoadingQuick.tsx`, `src/components/tryon/GenerationErrorState.tsx`.
- **Output:** pulse loading state and clear retry UX.

### Task 5.6: Build results page
- **Files:** `src/app/(protected)/tryon/[jobId]/page.tsx`, `src/components/tryon/ResultsView.tsx`.
- **Output:** comparison layout, fit analysis card, action buttons.
- **Phase verify:** `pnpm lint && npx tsc --noEmit && pnpm build`.

## Phase 6 - Dashboard, Wardrobe, and Reuse Flows

### Task 6.1: Build dashboard page
- **Files:** `src/app/(protected)/dashboard/page.tsx`, `src/components/dashboard/TryOnHistoryGrid.tsx`.
- **Output:** usage counters + recent jobs + delete action.

### Task 6.2: Build wardrobe page and filters
- **Files:** `src/app/(protected)/wardrobe/page.tsx`, `src/components/wardrobe/WardrobeGrid.tsx`.
- **Output:** filterable grid with edit/delete actions.

### Task 6.3: Add wardrobe CRUD API
- **Files:** `src/app/api/wardrobe/route.ts`, `src/app/api/wardrobe/[id]/route.ts`.
- **Output:** create/update/delete with max-20 guard.

### Task 6.4: Implement save-from-results flow
- **Files:** results components + wardrobe API integration.
- **Output:** save clothing item from job result with duplicate URL soft warning.

### Task 6.5: Add try-other-mode and try-another-item actions
- **Files:** results page + wizard state handoff helpers.
- **Output:** fast reuse flows described in spec.
- **Phase verify:** `pnpm lint && npx tsc --noEmit`.

## Phase 7 - Reliability, UX Polish, and Launch Readiness

### Task 7.1: Add reusable error boundaries
- **Files:** `src/app/error.tsx`, route-level `error.tsx` as needed.
- **Output:** graceful failures with retry affordance.

### Task 7.2: Add toast/notification system
- **Files:** `src/components/shared/Toaster.tsx` and action call sites.
- **Output:** success/error notifications for saves, deletes, and copy link.

### Task 7.3: Implement double-submit guards
- **Files:** wizard submit controls + API action wrappers.
- **Output:** single-flight submissions with disabled states.

### Task 7.4: Add generation beforeunload warning
- **Files:** generation loading component hook logic.
- **Output:** user warning before navigation away during in-flight generation.

### Task 7.5: Run full validation and doc sync
- **Files:** `README.md`, `docs/` updates as needed.
- **Output:** final command verification and docs aligned to implemented behavior.
- **Final verify:** `pnpm lint && npx tsc --noEmit && pnpm build`.

---

## Cross-Phase Risks and Mitigations
- **Gemini instability:** add retries and clear user-safe fallback errors.
- **Quota race conditions:** enforce limits in DB-backed server checks, not UI alone.
- **Blob growth:** track soft-deleted jobs and add cleanup task after launch.
- **Scope creep:** keep v1 limited to single-avatar behavior despite future-ready schema.

## Definition of Done (v1)
- Auth + onboarding redirect logic works end-to-end.
- Both try-on modes complete with expected UX and failure handling.
- Results can be saved to wardrobe and viewed from dashboard history.
- Quotas and limits are enforced server-side.
- Core pages are responsive and pass lint/typecheck/build.
