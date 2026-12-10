# Development roadmap

Engineering roadmap for the frontend. Product phases (multi-programme kernel, Sunday school + mentorship, course-file RAG) are **planned** and owned by [`docs/product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md`](docs/product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md) — this file does not redefine product scope. Keep it current as work lands.

## Done

- NgRx store slices for all data APIs (courses, students, teachers, branding, favorites, discussions, user-role, questionnaire, chat, mail, file-download, health-check) following the `iam` reference; consumers routed through facades.
- `AuthService` session helpers consolidated into the session facade + `LogoutService`; `AuthService` is now purely IAM's api-service.
- Tailwind v4 bridged to the `--ds-*` tokens (`src/tailwind.css`, `.postcssrc.json`), preflight off.
- Engineering rules in [`.cursor/rules/`](.cursor/rules/) and conventions in [`CLAUDE.md`](CLAUDE.md); `STYLING.md`; these project docs.

## Next (technical)

1. **Store tests.** Reducers, selectors, and facades/effects for the new slices (none yet; specs are mostly stubs). Reference: `store/iam/iam.reducer.spec.ts`. See [`.cursor/rules/testing.mdc`](.cursor/rules/testing.mdc).
2. **Selector-driven reads.** Facades are request/response wrappers today. Move components to read `toSignal(facade.x$)` from selectors, with lifecycle/filter effects loading data, so the store acts as a real read-model (the pattern `CLAUDE.md` describes).
3. **Lazy-load routes.** Routes are eagerly loaded and the production build exceeds its bundle budget. Lazy routes are the direct fix. See [`.cursor/rules/performance.mdc`](.cursor/rules/performance.mdc).
4. **Re-enable 401 auto-logout** in `header.interceptor.ts` once backend auth is ready (now wired to `LogoutService`).

## Then

5. **Mobile (Capacitor).** The next product priority. Capacitor deps are scaffolded; follow [`.cursor/rules/mobile.mdc`](.cursor/rules/mobile.mdc). Decide the web/mobile split (shared services/UI) before building screens.
6. **Finish the Angular 18→21 migration** housekeeping on this branch (e.g. consider the esbuild `application` builder).

## Planned (product — see docs)

Library/AI Mode hardening, multi-programme kernel, Sunday school + mentorship, Phase 2 course-file RAG. Treat these as vision until scheduled; prefer code under `src/` as the truth for what ships. Start at [`docs/DOCUMENTATION-INDEX.md`](docs/DOCUMENTATION-INDEX.md).

## Working agreement

Every change follows the mandatory call path, the incremental-migration rule (migrate what you touch), and the [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) before it is "done".
