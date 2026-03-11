# AGENTS.md
Guidance for agentic coding assistants operating in this repository.

## 1) Repository Snapshot
- Stack: Next.js App Router + TypeScript + Tailwind v4 + Clerk + Drizzle + Gemini.
- Runtime model: server-centric routes with protected `(protected)` pages and API handlers.
- Package manager: `pnpm` (lockfile: `pnpm-lock.yaml`). Prefer pnpm unless explicitly asked otherwise.
- Rule of truth: when docs and implementation conflict, trust the code currently in `src/`.

## 2) External Rule Files (Cursor/Copilot)
Checked locations:
- `.cursorrules` -> not found
- `.cursor/rules/` -> not found
- `.github/copilot-instructions.md` -> not found

If any of these files are added later, read and obey them before making changes.

## 3) Core Toolchain
- Node.js: 20+
- Next.js: `16.1.6`
- React: `19.2.3`
- TypeScript: strict mode
- ESLint: v9 + `eslint-config-next`
- Styling: Tailwind CSS v4 (`@import "tailwindcss"` in globals)

## 4) Important Paths
- App routes/layouts: `src/app/**`
- Route protection: `src/proxy.ts`
- APIs: `src/app/api/**/route.ts`
- Data layer: `src/lib/db/**`
- AI integration: `src/lib/gemini.ts`
- Image preflight/validation helpers: `src/lib/images/preflight.ts`
- Shared UI: `src/components/**`
- Hooks: `src/hooks/**`
- Types: `src/types/index.ts`
- Plans/docs: `docs/**`, `docs/plans/**`

## 5) Build, Lint, Typecheck, Run
Use these commands from repo root:

```bash
pnpm install
pnpm dev
pnpm build
pnpm start
pnpm lint
npx tsc --noEmit
pnpm db:generate
pnpm db:migrate
pnpm db:studio
```

Equivalent npm commands are acceptable for non-db scripts.

## 6) Database Environment Notes
- If `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` exist, migrations target Turso/libSQL.
- If absent, local SQLite fallback is used (project-local DB file).
- After schema edits in `src/lib/db/schema.ts`, generate migration and apply it before testing pages that query changed columns.

## 7) Tests and Single-Test Guidance
Current status (at time of writing):
- No `test` script in `package.json`.
- No Jest/Vitest/Playwright/Cypress config found.
- No committed `*.test.*` / `*.spec.*` files found.

Therefore, validation baseline is:
- `pnpm lint`
- `npx tsc --noEmit`
- `pnpm build`

If a test runner is added later, use focused single-test commands:
- Vitest file: `pnpm vitest run path/to/file.test.ts`
- Vitest test name: `pnpm vitest run -t "test name"`
- Jest file: `pnpm jest path/to/file.test.ts`
- Jest test name: `pnpm jest -t "test name"`
- Playwright file: `pnpm playwright test tests/example.spec.ts`
- Cypress spec: `pnpm cypress run --spec cypress/e2e/example.cy.ts`

## 8) TypeScript Guidelines
- Keep strict compatibility; avoid `any` unless truly unavoidable.
- Prefer explicit types for public function params/returns.
- Use discriminated unions for API/result states instead of boolean soup.
- Narrow `unknown` before use.
- Prefer small, composable helper functions over giant handlers.

## 9) Imports and Module Boundaries
- Use ESM imports only.
- Keep imports at file top.
- Prefer alias imports `@/...` for cross-folder code under `src`.
- Use relative imports inside same folder subtree when it improves locality.
- Remove dead/unused imports immediately.

## 10) Formatting and File Hygiene
- 2-space indentation.
- Double quotes in TS/TSX.
- Semicolons enabled.
- Avoid unrelated reformatting in touched files.
- Do not add comments unless clarifying non-obvious logic.

## 11) Naming Conventions
- Components: PascalCase (`TryOnWizard`).
- Variables/functions: camelCase.
- Constants: UPPER_SNAKE_CASE only for stable constants.
- Hooks: `useXxx` naming and client-only where needed.
- Next route modules must use conventions (`page.tsx`, `layout.tsx`, `route.ts`, `error.tsx`).

## 12) Next.js and React Practices
- Default to Server Components; add `"use client"` only when required.
- Keep route modules thin; move reusable logic to `src/lib` or `src/components`.
- Use Next built-ins (`next/image`, metadata API, `next/font`) when applicable.
- Avoid hydration mismatches: do not initialize render-critical state from client-only sources during SSR.

## 13) API and Error Handling
- Validate at boundaries (route handlers, webhook handlers, adapters).
- Return structured error payloads when possible (`error`, `code`, `retryable`).
- Keep user-facing errors safe and actionable.
- Do not leak provider secrets, stack traces, or internal IDs to clients.
- Handle expected failure branches explicitly (quota, auth, not found, validation fail).

## 14) Data and Security Rules
- Never log secrets, tokens, or raw auth headers.
- Keep env var reads server-side unless variable is intentionally public (`NEXT_PUBLIC_*`).
- Enforce ownership checks on protected resources (`job.userId`, wardrobe item ownership).
- For webhook verification, fail closed when signature headers are missing/invalid.

## 15) Styling and UI/UX Consistency
- Use Tailwind utilities and existing design tokens in `globals.css`.
- Maintain light/dark compatibility when changing UI components.
- Reuse shared primitives in `src/components/ui/**`.
- Preserve accessibility: keyboard navigation, labels, and visible focus states.

## 16) Change Management for Agents
- Keep edits minimal and scoped to user request.
- Preserve backward compatibility unless explicitly asked to break it.
- If behavior or commands change, update docs in `docs/` (and this file when relevant).
- Do not silently introduce new frameworks or infra.

## 17) Pre-Handoff Checklist
Before finishing, run when feasible:

```bash
pnpm lint
npx tsc --noEmit
pnpm build
```

If schema changed, also run:

```bash
pnpm db:generate
pnpm db:migrate
```

In handoff notes, list exactly what you validated and any commands not run.
