# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Angular 21 single-page app (`majestic-warhorse`, zoneless) — a learning/course platform with admin, teacher, and student roles. Uses NgRx for state, Angular Material + CDK for UI, Supabase for OAuth, and deploys to Cloudflare Workers (static assets + SPA fallback).

The app uses **NgModule-based bootstrap** (`AppModule`), not standalone bootstrapping. New features follow the existing module/component conventions; individual components may be marked `standalone` and imported into the module.

## Commands

```bash
npm start                     # ng serve → http://localhost:4200
npm run build                 # dev build into dist/majestic-warhorse
npm run build:cloudflare      # production build (uses environment.prod.ts)
npm run deploy:cloudflare     # prod build + wrangler deploy
npm run preview:static        # serve the built dist/ locally
npm test                      # ng test (Vitest + jsdom; npm run test:ci runs once)
npm run lint                  # ng lint (angular-eslint)
npm run prettier              # format src/**
```

Run a **single test** by narrowing the run (do not commit `it.only`):
`ng test shared-services --include='libs/shared-services/src/store/iam/iam.reducer.spec.ts'`. Tests run in jsdom (no browser needed). Run them from a shell whose working directory starts with an uppercase drive letter (`C:/...`), or Vitest cannot find its runner on Windows.

Node 20–24 is required (`engines`). Package manager is npm 10.9.2.

## Architecture

**Two backend APIs + Supabase.** The frontend talks to two separate backends, configured in `apps/web/src/environments/`:
- `iamApi` — identity/auth/IAM backend (login, roles, organizations).
- `majesticWarhorseApi` — the main "Logic" backend (courses, students, teachers, AI mode, etc.).
- Supabase (`supabaseUrl` / `supabaseAnonKey`) handles OAuth sign-in flows via `apps/web/src/app/core/auth/`.

API clients live in `libs/shared-services/src/api-service/` (`@shared-services/api-service/*`) (one service per domain: courses, students, teachers, registration, chat, branding, …). Cross-cutting services are in `apps/web/src/app/shared/services/`; presentational components (dialogs, modal, video player, toast stack) are in `libs/shared-ui` (`@shared-ui`) and generic services in `libs/shared-services` (`@shared-services`); the sidebar, footer and phone bottom nav are in `apps/web/src/app/components/layout/`; auth/session/branding/theme primitives are in `apps/web/src/app/core/`.

**HTTP headers are injected globally** by `HeaderInterceptors` (`apps/web/src/app/interceptors/header.interceptor.ts`): it reads the bearer token from `sessionStorage.authToken` and an `x-app-id` from `AppContextService`. Do not add these headers manually in individual requests. (The 401 auto-logout path is currently commented out pending backend auth work.)

**State management (NgRx).** Store lives in `libs/shared-services/src/store/` (`@shared-services/store/*`), so the web, mobile and desktop apps share it. The `iam` feature (`store/iam/`) is the main slice and follows the actions / reducer / effects / selectors / **facade** / state / utils pattern — components inject the `*.facade.ts`, not the store directly. `IamEffects` is the only effect registered in `AppModule`. `store-sanitizer.ts` strips sensitive data from Redux DevTools (dev only). Strict runtime checks are on; serializability checks are dev-only.

**Routing / app shell.** `app-routing.module.ts` — `DashboardComponent` is the authenticated app shell; the overview lives at `/dashboard` and other pages are flat routes (`/courses`, `/settings`, …), guarded by `authGuard`. Page routes are lazy-loaded with `loadComponent`; keep new routes lazy.

**Service worker is intentionally disabled.** `ServiceWorkerModule` is registered with `enabled: false`, and `main.ts` actively unregisters any legacy Angular service worker and clears Cache Storage on startup (guarded by the `mw-sw-cleanup-v1` localStorage key, kept in sync with `index.html`). Don't re-enable the SW without coordinating both places.

## Workspace layout

Full map, alias table and the plan for Android, iOS and desktop apps: [`docs/frontend_architecture/WORKSPACE-STRUCTURE.md`](docs/frontend_architecture/WORKSPACE-STRUCTURE.md).

```
apps/web/src/       the Angular app (app/, assets/, environments/, tailwind.css, animations.css)
libs/shared-ui/     presentational components, imported as `@shared-ui`
libs/shared-services/  framework-level services, imported as `@shared-services`
styles/             global SCSS and design tokens (`@use 'styles/index'` works from anywhere)
```

Import app code with `@web-app/*`, `@web-env/*` and `@web-testing/*` (they map into `apps/web/src`). Libraries must not import app code, the store, pages or API services, `shared-services` must not import `shared-ui`, and apps never import each other; ESLint enforces this. `ng test` runs the app and both libraries; target one with `ng test shared-ui`. Reusable sidebar and nav pieces are in `components/layout/`. Native apps (`apps/mobile`, `apps/desktop`) are added later, each with its own alias prefix.

## Environments & secrets

`ng build` swaps `environment.ts` → `environment.prod.ts` via `angular.json` `fileReplacements`. `environment.ts` currently contains a Supabase anon key and local API URLs; `environment.prod.ts` holds production URLs. Change API endpoints here, not in services.

## Docs

`docs/` is a curated knowledge base — start at `docs/DOCUMENTATION-INDEX.md`, which maps each subfolder (product_requirements, workflow, service_architecture, frontend_architecture, ai-architecture, design_v1) and `API_DOCUMENTATION.md`. Each folder owns one concern; link rather than duplicate.

## Windows / shell

This repo is developed on Windows (PowerShell). Per `.cursor/rules/windows-shell-scripts.mdc`: never open `.sh` files in the editor — run them explicitly via `bash path/to/script.sh` (or convert to `.ps1`/PowerShell). Prefer PowerShell one-liners on Windows.

## Code conventions

These apply to **new and changed code**. Don't mass-migrate existing code to match — adopt per file as you touch it.

**Incremental migration (when you touch a file).** Migrate slowly and only what the task already touches. Do not start a migration on its own, and do not rewrite a component just because it is old. When you edit a file for a task, bring the parts you are already changing up to the current patterns, in the same change:

- **Styling** → Tailwind utilities + `--ds-*` token classes per [`STYLING.md`](STYLING.md). In the component you touch, replace hardcoded hex and px values, and move inline styles and component SCSS to utilities. Prefer utilities over new `*.component.scss`. A component's remaining SCSS stays until you next change that part. The goal is one source: to change a size, radius, spacing or colour, you edit `styles/_variables.scss` (colours in `_themes.scss`), not individual pages.
- **Data access** → the `component → facade → store → effect → *-api.service` call path below. If the file you are editing still injects an `*-api.service` (or `Store`) directly, route it through the feature facade. If the feature has no slice yet, add the smallest one that fits the `store/iam/` pattern (actions, reducer, effects, selectors, facade).
- **Component style** → standalone, `OnPush`, `inject()`, signals, `@if` / `@for`, typed forms, `takeUntilDestroyed()`, for the component you are changing.
- **Tests** → every behavior change ships a Vitest spec per [`.cursor/rules/testing.mdc`](.cursor/rules/testing.mdc). Touch a component, keep its spec green and add the case that covers your change.
- **Responsive** → every UI change works on mobile, tablet and desktop (rules below).

Scope all of this to what the task touches and its immediate surroundings. It does not license rewriting unrelated code in the file (see *Surgical changes*). Preserve the existing design and behavior exactly: a styling migration must not change colours, spacing or interaction states. Keep the diff reviewable and verify the build and tests. If a full migration of the touched area would balloon the diff or risk behavior, do the task, migrate what is safe, and note what remains rather than forcing it.

**Detailed rules.** Read the matching `.cursor/rules/*.mdc` before editing the area it covers:

- [`.cursor/rules/core-engineering.mdc`](.cursor/rules/core-engineering.mdc) — naming, secrets/config, dependency direction, errors, dependency policy. *(always)*
- [`.cursor/rules/refactoring-and-reuse.mdc`](.cursor/rules/refactoring-and-reuse.mdc) — refactoring workflow and DRY/reuse. *(always)*
- [`.cursor/rules/typescript.mdc`](.cursor/rules/typescript.mdc) — TS strictness, runtime validation at boundaries, early returns.
- [`.cursor/rules/angular-state-rxjs.mdc`](.cursor/rules/angular-state-rxjs.mdc) — signals, NgRx, and RxJS hygiene around the call path above.
- [`.cursor/rules/styling-accessibility.mdc`](.cursor/rules/styling-accessibility.mdc) — Tailwind + `--ds-*` tokens + Angular Material and WCAG 2.1 AA (see also [`STYLING.md`](STYLING.md)).
- [`.cursor/rules/testing.mdc`](.cursor/rules/testing.mdc) — Vitest + jsdom, zoneless test helpers, colocated specs, behavior coverage.
- [`.cursor/rules/performance.mdc`](.cursor/rules/performance.mdc) — bundle size, lazy routes, client cache.
- [`.cursor/rules/documentation.mdc`](.cursor/rules/documentation.mdc) — JSDoc, feature READMEs, Last verified dates.
- [`.cursor/rules/infrastructure.mdc`](.cursor/rules/infrastructure.mdc) — Cloudflare Workers deploy and GitHub Actions CI.
- [`.cursor/rules/mobile.mdc`](.cursor/rules/mobile.mdc) — Capacitor conventions (forward guidance; mobile is the next priority).
- [`.cursor/rules/windows-shell-scripts.mdc`](.cursor/rules/windows-shell-scripts.mdc) — Windows/PowerShell shell conventions.

These adapt the applicable subset of the reference set in `docs/project-x-reference/rules/` to this repo. The reference set's backend, database, GCP/OpenTofu/Docker, and PrimeNG/Nx mobile-UI rules do not apply here.

**NgRx call path (mandatory).** Data flows one direction only:

```
component → facade → store → effect → *-api.service → API
```

| Layer | May | May NOT |
| ----- | --- | ------- |
| Component | Inject the feature `*.facade.ts`; read via `toSignal(facade.x$)` or `async` pipe; dispatch through facade methods; hold local `signal()`/`computed()` UI state | Inject `Store`; dispatch actions directly; call effects; call an `*-api.service` or Supabase client; kick off loads (`loadX()`) |
| Facade | `select` from the store; expose `dispatch` wrappers (create/update/delete, setFilter, …) | HTTP, Supabase, or any `*-api.service` call |
| Effect | Call the feature `*-api.service.ts`, dispatch results | — |
| `*-api.service` (`api-service/`) | Call HTTP / Supabase | Be called from a component or facade — effects only |

Components must not start fetches; a lifecycle or filter-change **effect** loads data. The `iam` slice (`store/iam/`) is the reference implementation of the actions/reducer/effects/selectors/**facade**/state/utils pattern.

**Angular component style (Angular 21, zoneless):**

- **Standalone components** (`standalone: true`); `inject()` for DI; `private` on private members. `LoginPageComponent` is an existing standalone example.
- **`ChangeDetectionStrategy.OnPush`** on new components.
- Local UI state (dialog open, inline edit, hover) in `signal()`; derived state in `computed()`. Shared/entity state stays in NgRx + facade. Use RxJS/effects for debounce, cancellation, and streams.
- Inputs/outputs via `input()`, `output()`, `model()`; `@if` / `@for` / `@switch` in templates (not `*ngIf`/`*ngFor`).
- **Typed reactive forms** (`FormGroup`/`FormControl` + `Validators.*`); show errors via `touched`/`invalid` with accessible, linked messages. The server still validates API bodies.
- Unsubscribe with `takeUntilDestroyed()`, not manual `ngOnDestroy` bookkeeping.
- **Trust boundaries:** validate `sessionStorage`/`localStorage` values and route/deep-link params before trusting them. Avoid `as any`.

**Styling.** Use the `--ds-*` semantic tokens from `styles/` — no hardcoded hex, gradients, glows, or `text-transform: uppercase` on labels in components (see the design-system work in `styles/_design-system.scss` and `_themes.scss`). Gradients and extra colours only through named `--ds-*` tokens (`bg-hero`, `bg-ai`, `cat-*`, `badge`; see `STYLING.md`). Sentence case for labels.

**Responsive (mobile, tablet, desktop).** Every new or changed screen works at 375px (phone), 768px (tablet) and 1280px (desktop) before it is done. Build mobile-first: unprefixed utilities are the phone layout, then `sm:` (640px), `md:` (768px, tablet), `lg:` (1024px), `xl:` (1280px) add to it. Do not stop at `sm:` and `lg:`; check what a 768px to 1023px tablet gets. No fixed pixel widths on containers (use `w-full`, `max-w-*`, `min-w-0`), tables and wide content scroll inside `overflow-x-auto`, touch targets are at least 44px, and nothing relies on hover alone. Details and a checklist are in [`STYLING.md`](STYLING.md). Say in your summary which widths you checked, and do not claim a visual check you did not do.

**Accessibility (WCAG 2.1 AA).** Icon-only buttons need an `aria-label` (decorative icons `aria-hidden="true"`); every `<img>` needs `alt`; dialogs trap focus and restore it on close; keyboard focus rings must be visible in all three themes.

---

## Behavioral guidelines

Guidelines to reduce common LLM coding mistakes. Merge with the project-specific instructions above as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think before coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity first

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

### 4. Goal-driven execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
