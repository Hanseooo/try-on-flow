# Plans Folder

This folder stores executable implementation plans derived from the product docs in `docs/`.

## Purpose
- Break large features from `SPEC.md` into manageable phases and tasks.
- Keep execution order explicit so multiple agents can work consistently.
- Track dependencies across architecture, database, API, and UI work.

## Source Documents
- `docs/SPEC.md`
- `docs/ROADMAP.md`
- `docs/ARCHITECTURE.md`
- `docs/DATABASE.md`
- `docs/USER_FLOW.md`
- `docs/EDGE_CASES.md`
- `docs/TECH_STACK.md`
- `docs/ENV.md`

## Naming Convention
- Use: `YYYY-MM-DD-<feature-or-scope>.md`
- Example: `2026-03-09-v1-execution-plan.md`

## Plan Quality Checklist
- Include a clear goal and architecture summary.
- Split work into phases, then tasks with concrete outputs.
- List exact file paths to create/modify for each task.
- Include verification commands after each task or phase.
- Capture blockers, assumptions, and open questions explicitly.

## Execution Notes
- Prefer incremental, merge-safe changes.
- Keep each task small enough for a short PR.
- Validate each phase with:
  - `pnpm lint`
  - `npx tsc --noEmit`
  - `pnpm build` (when feasible)
