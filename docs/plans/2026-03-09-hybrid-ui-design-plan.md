# TryOnFlow Hybrid UI Design Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ship a hybrid UI system that blends fashion-editorial brand expression with highly usable task-oriented flows for onboarding, try-on, dashboard, wardrobe, and profile.

**Architecture:** Keep task-heavy pages (wizard, forms, dashboard grids) on a stable utility layout while applying editorial visual language to landing and result storytelling surfaces. Use design tokens in `globals.css` and reusable components in `src/components` to keep consistency. Use shadcn/ui for accessible primitives and Magic UI only for non-critical decorative/presentation elements.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui, optional Magic UI, next/font, next-themes.

---

## UI Direction Decisions

- **Primary direction:** Hybrid editorial + utility.
- **Library policy:**
  - shadcn/ui for core interaction primitives (button, dialog, form, tabs, toast, sheet, skeleton).
  - Magic UI for optional motion/background accents on marketing and result pages.
  - No Magic UI dependency in critical form logic, auth, or try-on submission flow.
- **Theme policy:** full dark mode support via semantic tokens and class-based theme switching.
- **Accessibility baseline:** keyboard navigation, visible focus states, semantic headings, contrast-safe palettes.

## Visual System Targets

- **Typography:** one expressive display face for headings + one neutral sans for content/forms.
- **Color:** warm neutral base with one accent color family; avoid purple-heavy defaults.
- **Theming:** define both light and dark token sets from day one (`:root` and `.dark`).
- **Layout:** editorial composition on `/` and `/tryon/[jobId]`; strict grid and predictable spacing for `/tryon`, `/dashboard`, `/profile`, `/wardrobe`.
- **Motion:** page-intro reveal + loading-state motion only; avoid distracting micro-animations in forms.

---

### Task 1: Define global tokens and typography system

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Create: `src/lib/design/tokens.ts`

**Step 1: Add color, spacing, radius, and shadow tokens**
- Add CSS variables for semantic surfaces, text, border, accent, success/warn/error.
- Add tokens for radius scale and elevation.
- Add parallel dark theme token set under `.dark`.

**Step 2: Add font strategy**
- Use `next/font` for one display and one body font family.
- Expose CSS variables for both and map to utility classes.

**Step 3: Add TS token map for component usage**
- Export static constants for spacing/radius/motion durations from `tokens.ts`.

**Step 4: Verify style baseline**
- Run: `pnpm lint && npx tsc --noEmit`
- Expected: PASS.

**Step 5: Commit**
- `git add src/app/globals.css src/app/layout.tsx src/lib/design/tokens.ts`
- `git commit -m "design: add global UI tokens and typography foundation"`

---

### Task 2: Install and scaffold core UI primitives

**Files:**
- Modify: `package.json`
- Create: `src/components/ui/*` (shadcn components)
- Create: `src/lib/utils.ts`
- Create: `src/components/shared/ThemeToggle.tsx`
- Modify: `src/app/layout.tsx`

**Step 1: Install shadcn baseline dependencies**
- Add required deps for shadcn/ui primitives.

**Step 2: Generate primitives**
- Add `button`, `input`, `label`, `textarea`, `select`, `tabs`, `dialog`, `sheet`, `badge`, `card`, `skeleton`, `toast`.

**Step 3: Add dark mode foundation**
- Install and wire `next-themes` provider.
- Add a `ThemeToggle` control in shared layout/header.

**Step 4: Add optional Magic UI dependency**
- Install only if used in Task 3+.
- Keep usage isolated to marketing/result presentation components.

**Step 5: Verify generated components build**
- Run: `pnpm lint && npx tsc --noEmit`
- Expected: PASS.

**Step 6: Commit**
- Commit generated and utility files with a focused message.

---

### Task 3: Build reusable layout shells (editorial + utility)

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/(protected)/layout.tsx`
- Create: `src/components/shared/AppHeader.tsx`
- Create: `src/components/shared/PageContainer.tsx`
- Create: `src/components/shared/EditorialHero.tsx`

**Step 1: Implement landing editorial shell**
- Add expressive headline composition, imagery slot, and CTA section.

**Step 2: Implement protected utility shell**
- Stable header + nav + responsive container for all protected pages.

**Step 3: Extract shared containers**
- Keep page paddings and max widths centralized in `PageContainer`.

**Step 4: Verify responsive behavior**
- Run: `pnpm dev`
- Expected: no overflow on 375px width; nav/CTA remain usable.
- Confirm both themes render correctly on landing and protected shell.

**Step 5: Commit**
- Commit shell components and route updates.

---

### Task 4: Build try-on design system components

**Files:**
- Create: `src/components/tryon/StepIndicator.tsx`
- Create: `src/components/tryon/ImageUploadZone.tsx`
- Create: `src/components/tryon/ModeCard.tsx`
- Create: `src/components/tryon/UsageCounter.tsx`
- Create: `src/components/tryon/ValidationMessage.tsx`

**Step 1: Implement wizard step indicator**
- Build compact, mobile-safe step progress bar and labels.

**Step 2: Implement upload zone primitive**
- Drag-drop + click target with visual states: idle, hover, error, selected.

**Step 3: Implement mode card variants**
- Variants for default, selected, disabled-limit, and warning-low-remaining.

**Step 4: Compose usage counter + validation message components**
- Keep messages consistent with `docs/EDGE_CASES.md` language.

**Step 5: Verify component integration compile**
- Run: `pnpm lint && npx tsc --noEmit`
- Expected: PASS.

---

### Task 5: Implement page-level UI for critical v1 routes

**Files:**
- Modify: `src/app/(protected)/onboarding/page.tsx`
- Modify: `src/app/(protected)/tryon/page.tsx`
- Modify: `src/app/(protected)/tryon/[jobId]/page.tsx`
- Modify: `src/app/(protected)/dashboard/page.tsx`
- Modify: `src/app/(protected)/wardrobe/page.tsx`
- Modify: `src/app/(protected)/profile/page.tsx`

**Step 1: Onboarding page UI pass**
- Build 3-step frame, form spacing rhythm, and progress structure.

**Step 2: Try-on wizard UI pass**
- Integrate StepIndicator, UploadZone, ModeCard, and warning/limit states.

**Step 3: Results page editorial pass**
- Side-by-side visual comparison and highlighted fit-analysis card.

**Step 4: Dashboard, wardrobe, profile utility pass**
- Improve card/grid hierarchy and empty states.

**Step 5: Verify app-wide responsive behavior**
- Run: `pnpm build`
- Expected: PASS.
- Confirm dark mode visuals across `/`, `/tryon`, `/tryon/[jobId]`, `/dashboard`, `/wardrobe`, `/profile`.

---

### Task 6: Add interaction feedback and polished states

**Files:**
- Create: `src/components/shared/GlobalToaster.tsx`
- Create: `src/components/shared/LoadingState.tsx`
- Modify: `src/app/layout.tsx`
- Modify: page/component files that trigger actions

**Step 1: Add global toaster mount**
- Include in root layout and standardize success/error messaging patterns.

**Step 2: Add skeleton/loading components**
- Add loading variants for generation and retry/error narratives.

**Step 3: Add dialog styles for fallback and confirmations**
- Apply consistent dialog visual language for HF unavailable and destructive actions.

**Step 4: Verify UX states**
- Run: `pnpm dev`
- Expected: loading, error, empty, and success states all visually coherent.

---

### Task 7: Accessibility and quality pass

**Files:**
- Modify: touched UI files across `src/app` and `src/components`

**Step 1: Focus and keyboard audit**
- Ensure all interactive components are reachable and have visible focus states.

**Step 2: Contrast and semantics audit**
- Validate heading structure and sufficient contrast in both normal and disabled states.
- Validate contrast in both light and dark themes.

**Step 3: Motion safety**
- Respect reduced motion preference for optional animations.

**Step 4: Final verification**
- Run: `pnpm lint && npx tsc --noEmit && pnpm build`
- Expected: PASS.

---

## Definition of Done (UI)

- Hybrid design language is clearly visible: editorial on brand/result surfaces, utility on task flows.
- shadcn/ui primitives drive core interactions consistently.
- Any Magic UI usage is optional/decorative and isolated from critical functionality.
- Dark mode is available with consistent token mapping and accessible contrast.
- Mobile and desktop layouts are both production-usable.
- Lint, typecheck, and build pass.

## Non-Goals

- No public marketing animation library overhaul beyond scoped accents.
- No visual redesign that alters v1 product behavior in `docs/SPEC.md`.
