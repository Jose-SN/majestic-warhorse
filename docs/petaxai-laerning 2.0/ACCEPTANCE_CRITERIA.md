# Acceptance criteria (definition of done)

A change is done when all of the following hold. These restate the enforceable parts of [`CLAUDE.md`](CLAUDE.md) and [`.cursor/rules/`](.cursor/rules/) as a checklist.

## Builds and checks

- `npm run build` succeeds (no new errors; the pre-existing bundle-budget warning is tracked in [TASKS.md](TASKS.md)).
- `npm run lint` has **no new errors** (existing `any` warnings are acceptable until typed; do not add error-level regressions).
- `npm test` covers the change: new/changed reducers, selectors, facades/effects, guards, and component behavior have specs (interactions and error/empty states, not just "should create"). See [`.cursor/rules/testing.mdc`](.cursor/rules/testing.mdc).

## Architecture and types

- Data flows `component → facade → store → effect → *-api.service`. Components do not inject `Store` or an `*-api.service`, and do not kick off their own fetches.
- No new `any`/unsafe casts; runtime values from storage, route params, Supabase, or imported JSON are validated at the boundary ([`.cursor/rules/typescript.mdc`](.cursor/rules/typescript.mdc)).
- The change is surgical: no unrelated refactors or formatting churn. Touched files are migrated to current patterns (Tailwind + tokens, facade path) per the incremental-migration rule, without changing unrelated code.

## UI and accessibility

- Styling uses Tailwind utilities + `--ds-*` tokens; no hardcoded hex/gradients/glows; sentence-case labels; one accent per screen.
- WCAG 2.1 AA for touched UI: keyboard reachable, visible focus in every theme, labels on inputs, `aria-label` on icon-only buttons, `alt` on images, dialogs trap/restore focus, `prefers-reduced-motion` respected, contrast met (4.5:1 normal / 3:1 large and UI). New foreground/background pairs checked across themes.

## Behavior and docs

- Behavior is **verified**, not assumed. If something can't be verified here (e.g. the AI chat SSE stream or a file download), say so and how it was checked.
- Secrets never land in source, the bundle, logs, `wrangler.jsonc`, or CI. Public config (API bases, Supabase anon key) stays in `src/environments/`.
- When behavior, architecture, or integrations change meaningfully, the owning doc/README is updated in the same change; stale docs removed. `docs/` ownership is respected (deep content there, pointers at root).

## Reporting

- Report outcomes faithfully: what was changed, what was verified, what remains. Out-of-scope issues are noted, not silently fixed or expanded into.
