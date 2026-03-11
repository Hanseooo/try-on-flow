# TryOnFlow v1 Hardening + UX Refactor Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Close reliability, validation, and UX gaps between the current implementation and `docs/SPEC.md` + `docs/EDGE_CASES.md`, while reducing avoidable Gemini calls and upload waste.

**Architecture:** Keep the current Next.js App Router structure, but introduce a stricter server contract for validation/generation lifecycle, cache validation outcomes on avatar/clothing assets, and refactor wizard state to avoid redundant work. Prioritize server truth (quota, ownership, job status) and progressively enhance UX (faster wizard, clearer errors, fewer dead ends).

**Tech Stack:** Next.js 16 App Router, TypeScript, Clerk, Drizzle (Turso/SQLite fallback), Vercel Blob, Gemini API, Tailwind, shadcn/ui.

---

## Why this plan exists (current risk summary)

- Validation is expensive/redundant now: images are validated, uploaded, then uploaded again for generation.
- Avatar reuse is inefficient: `Use saved avatar` fetches URL -> `File` client-side and revalidates each time.
- `/api/tryon/quick` increments quota before generation and does not consistently mark failed jobs.
- URL validation is brittle (`HEAD` only), and image dimension/min-size checks from docs are not enforced.
- Wizard UX has avoidable friction: URL edits can keep stale valid state, wardrobe picker is missing, and state recovery is limited.
- Several spec/edge-case promises are only partially implemented (delete confirmations, wardrobe edit flow, history-full behavior, retry-safe status handling).

---

## Phase 1 - Validation + Asset Pipeline Correctness (P0)

### Task 1.1: Add shared image preflight module (single source of truth)

**Files:**
- Create: `src/lib/images/preflight.ts`
- Modify: `src/app/api/validate/route.ts`
- Modify: `src/app/api/tryon/quick/route.ts`
- Modify: `src/app/api/onboarding/complete/route.ts`
- Modify: `src/app/api/profile/route.ts`

**Add**
- Shared checks for MIME (`jpg/png/webp`), max size (5MB), and min dimensions (>= 300x300).
- URL fetch strategy: try `HEAD`; fallback to streamed `GET` when `HEAD` fails/unsupported.

**Change**
- Stop duplicating validation logic per route.
- Return normalized user-safe messages aligned with `docs/EDGE_CASES.md`.

**Remove**
- Route-level ad hoc type/size checks where preflight replaces them.

**Verify**
- `pnpm lint && npx tsc --noEmit`

### Task 1.2: Validate avatar on onboarding/profile upload and cache result

**Files:**
- Modify: `src/lib/db/schema.ts`
- Create: `drizzle/migrations/*` (new migration)
- Modify: `src/lib/db/queries/avatars.ts`
- Modify: `src/app/api/onboarding/complete/route.ts`
- Modify: `src/app/api/profile/route.ts`
- Modify: `src/app/(protected)/tryon/page.tsx`
- Modify: `src/components/tryon/WizardStep1Photo.tsx`

**Add**
- Avatar validation metadata fields (example: `isValidated`, `validationReason`, `validatedAt`).
- On upload in onboarding/profile, run person validation once and persist status.

**Change**
- In try-on step 1, when selecting saved avatar with valid cached status, skip new Gemini validation and allow immediate continue.

**Remove**
- Client-side avatar URL -> `File` conversion for normal avatar path.

**Verify**
- New avatar upload stores validation status.
- Reusing validated avatar does not call `/api/validate` again.

### Task 1.3: Reuse validated blob assets in generation (no double upload)

**Files:**
- Modify: `src/app/api/validate/route.ts`
- Modify: `src/components/tryon/TryOnWizard.tsx`
- Modify: `src/hooks/useTryonWizard.ts`
- Modify: `src/app/api/tryon/quick/route.ts`

**Add**
- Validation response payload includes canonical `imageUrl` for accepted file/URL inputs.
- Wizard stores validated person/clothing `imageUrl` and sends these URLs to `/api/tryon/quick`.

**Change**
- `/api/tryon/quick` accepts validated URLs directly and only uploads when truly needed.

**Remove**
- Mandatory re-upload path for already-validated assets.

**Verify**
- End-to-end quick try-on performs one upload per user-provided local file (not two).

### Task 1.4: Harden Gemini request lifecycle and error semantics

**Files:**
- Modify: `src/lib/gemini.ts`
- Modify: `src/app/api/validate/route.ts`
- Modify: `src/app/api/tryon/quick/route.ts`

**Add**
- Request timeout via `AbortController` for image fetch + Gemini calls.
- Structured error mapping (`code`, `userMessage`, `retryable`).

**Change**
- Distinguish validation hard-fail vs retryable transient fail (do not over-reject borderline cases).
- Keep one user-safe error shape across validate and generation APIs.

**Remove**
- Mixed raw error strings returned directly from deep exceptions.

**Verify**
- Simulated 429/5xx errors show consistent retryable messaging.

---

## Phase 2 - Job, Quota, and Consistency Safeguards (P0)

### Task 2.1: Correct quota accounting and failed-job transitions

**Files:**
- Modify: `src/app/api/tryon/quick/route.ts`
- Modify: `src/lib/db/queries/daily-usage.ts`
- Modify: `src/lib/db/queries/tryon.ts`

**Add**
- Server-side sequence that guarantees failed generation writes `status: "failed"` + `errorMessage`.
- Idempotency guard key for duplicate submits (short-lived) or deterministic single-flight check.

**Change**
- Move quota increment to a deterministic point (after successful generation, or explicitly document/track charged attempts).
- Map `tryon_history_full` to explicit API status/code and user guidance.

**Remove**
- Silent `processing` leftovers on generation failure.

**Verify**
- Failure path leaves job in `failed` (never stuck `processing`).
- Quota behavior matches documented policy.

### Task 2.2: Implement history-full auto-cleanup policy from docs

**Files:**
- Modify: `src/lib/db/queries/tryon.ts`
- Modify: `src/app/api/tryon/quick/route.ts`
- Modify: `docs/EDGE_CASES.md` (only if behavior changes)

**Add**
- Cleanup oldest failed jobs before rejecting new creation when nearing 50-job cap.

**Change**
- Return clear warning signal when cleanup happened.

**Verify**
- At capacity, failed jobs are reclaimed first.

---

## Phase 3 - Wizard Usability + Spec Alignment (P1)

### Task 3.1: Fix stale validation state + improve URL UX

**Files:**
- Modify: `src/components/tryon/WizardStep2Clothing.tsx`
- Modify: `src/hooks/useTryonWizard.ts`
- Modify: `src/components/tryon/TryOnWizard.tsx`

**Add**
- Reset clothing validation whenever URL value changes after a valid result.
- Optional debounce auto-validate for URL (manual button remains fallback).

**Change**
- Disable continue when validation is stale/pending.

**Verify**
- Editing validated URL invalidates step until revalidated.

### Task 3.2: Add wardrobe picker path (spec parity)

**Files:**
- Modify: `src/components/tryon/WizardStep2Clothing.tsx`
- Modify: `src/components/tryon/TryOnWizard.tsx`
- Modify: `src/app/(protected)/tryon/page.tsx`
- Create: `src/components/tryon/WardrobePicker.tsx` (if needed)

**Add**
- Step 2 option to pick saved wardrobe item.

**Change**
- Selected wardrobe item sets clothing source + validation state quickly.

**Verify**
- User can complete try-on without uploading/pasting new clothing URL.

### Task 3.3: Preserve wizard draft across refresh/navigation

**Files:**
- Modify: `src/hooks/useTryonWizard.ts`

**Add**
- `sessionStorage` draft persistence for step index, URL input, selected sources, and validation snapshot metadata.

**Change**
- Restore safely on mount; clear after successful generation.

**Verify**
- Refresh on step 2/3 restores wizard context.

---

## Phase 4 - UI/UX and Accessibility Hardening (P1)

### Task 4.1: Replace raw file inputs with reusable upload primitive

**Files:**
- Create: `src/components/tryon/ImageUploadZone.tsx`
- Modify: `src/components/tryon/WizardStep1Photo.tsx`
- Modify: `src/components/tryon/WizardStep2Clothing.tsx`
- Modify: `src/components/onboarding/AvatarStep.tsx`
- Modify: `src/components/profile/ProfileEditor.tsx`

**Add**
- Unified drag/drop + keyboard-accessible upload surface with explicit error and selected states.

**Change**
- Consistent microcopy, focus ring, and disabled/loading UI across all upload points.

**Verify**
- Keyboard-only flow works for upload/select/remove actions.

### Task 4.2: Fix object URL lifecycle and preview memory leaks

**Files:**
- Create: `src/hooks/useObjectUrl.ts`
- Modify: `src/components/tryon/WizardStep1Photo.tsx`
- Modify: `src/components/tryon/WizardStep2Clothing.tsx`
- Modify: `src/components/onboarding/AvatarStep.tsx`

**Add**
- Shared object URL hook that always revokes old URLs.

**Remove**
- Inline `URL.createObjectURL` patterns that do not reliably cleanup.

**Verify**
- Repeated file changes do not leak object URLs.

### Task 4.3: Fill high-value interaction gaps from spec

**Files:**
- Modify: `src/components/dashboard/TryOnHistoryGrid.tsx`
- Modify: `src/components/wardrobe/WardrobeGrid.tsx`
- Modify: `src/components/tryon/ResultsView.tsx`
- Modify: `src/app/api/wardrobe/[id]/route.ts`

**Add**
- Delete confirmations for dashboard/wardrobe destructive actions.
- Wardrobe edit action (name/size/tags minimum).
- Results action: "Try Another Item" prefill preserving person source.

**Change**
- Better empty/error states and retry affordances.

**Verify**
- Destructive actions require confirmation and provide clear completion feedback.

---

## Phase 5 - Refactor + Cleanup + Docs Sync (P2)

### Task 5.1: Remove dead/duplicate code paths

**Files:**
- Modify: `src/hooks/useTryonWizard.ts`
- Modify: `src/components/tryon/TryOnWizard.tsx`
- Modify: `src/app/api/onboarding/complete/route.ts`
- Modify: `src/app/api/profile/route.ts`
- Modify: `src/app/api/tryon/quick/route.ts`

**Remove**
- Unused wizard state fields (e.g., dead `result` state if not used).
- Unused `skipAvatar` form field if server does not consume it.
- Repeated user-resolution logic where `resolveUserByClerkId` can be shared.

**Change**
- Keep route handlers thin, push reusable logic into `src/lib/*` modules.

### Task 5.2: Align docs with final behavior

**Files:**
- Modify: `docs/SPEC.md`
- Modify: `docs/EDGE_CASES.md`
- Modify: `docs/ARCHITECTURE.md`
- Modify: `docs/USER_FLOW.md`
- Modify: `docs/ENV.md` (if new env flags/timeouts added)

**Change**
- Update only what changed in implementation (no speculative roadmap edits).

**Verify**
- Docs match actual API behavior, limits, and UI pathways.

---

## Recommended Execution Order

1. Phase 1 (validation/assets)
2. Phase 2 (job/quota consistency)
3. Phase 3 (wizard usability)
4. Phase 4 (UI/accessibility)
5. Phase 5 (cleanup/docs)

---

## Validation checklist per phase

- `pnpm lint`
- `npx tsc --noEmit`
- `pnpm build` (at least after Phases 2, 4, and 5)

Manual smoke checklist:
- Onboarding avatar upload validates and stores status.
- Try-on with saved validated avatar does not revalidate unnecessarily.
- Clothing URL path works for hosts that reject `HEAD`.
- Generation failure surfaces clean message and writes `failed` job state.
- Quota + history limits behave exactly as documented.
- Step 2 wardrobe selection and Step 3 submit flow are keyboard-usable.

---

## Non-goals for this refactor

- No new generation providers or multi-model fallback beyond Gemini.
- No multi-avatar feature expansion.
- No billing/subscription system changes.
