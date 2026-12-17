# System architecture

Last verified: 2026-12-17.

Entry point. Deep narratives live in [`docs/frontend_architecture/FRONTEND-ARCHITECTURE.md`](../frontend_architecture/FRONTEND-ARCHITECTURE.md) and [`docs/service_architecture/`](../service_architecture/) (IAM, Learning/Logic, AI). This summarizes the frontend as built.

**Learning 2.0 identity model** (organization vs independent teacher, multi-role users, public/private course access, diagrams): [`space-architecture.md`](./space-architecture.md). User journeys: [`USER_FLOWS.md`](./USER_FLOWS.md).
## Runtime context

```
            Supabase Auth (Google PKCE)
                   ▲
                   │ sign-in
   Browser ── Angular SPA (this repo)
                   │                 ┌──────────────┐
                   ├─ Bearer + x-app-id ─▶ IAM API   │ identity, orgs, applications
                   └─ Bearer ──────────▶ Logic API  │ courses, roster, library, chat proxy
                                         └─────┬─────┘
                                               └─▶ Shared AI (backend only; never from the browser)
```

## App shell and routing

- `AppModule` bootstraps the app (NgModule-based). `app-routing.module.ts` defines **eagerly loaded** routes (no lazy modules).
- Public routes: `login`, `auth/callback`, `forgetpassword`, `signup`, `how-it-works`, `website`.
- `org-picker` and the authenticated area (`DashboardComponent` shell) are guarded by `authGuard`. Dashboard children are flat routes: `dashboard`, `ai-mode`, `courses`, `course-upload`, `course-details`, `library`, `directory` (teachers/students), `approval`, `assessment`, `settings`, `pricing`, …

## Data flow (mandatory)

```
component → facade → store → effect → *-api.service → API / Supabase
```

- Components inject a feature **facade**, never `Store` or an `*-api.service` directly.
- Facades select from the store and dispatch; they do no HTTP.
- Effects call the feature `*-api.service` (`src/app/services/api-service/`) and dispatch results.
- `store/iam/` is the reference slice. See [`.cursor/rules/angular-state-rxjs.mdc`](.cursor/rules/angular-state-rxjs.mdc).

## Store slices (`src/app/store/`)

`iam`, `session` (persisted), `courses`, `students`, `teachers`, `branding`, `favorites`, `discussions`, `userRole`, `questionnaire`, `chat`, `mail`, `fileDownload`, `healthCheck`. A shared `runAction` helper (`store/shared/facade-runner.ts`) lets facades expose the former api-service call shapes while routing through the store. Redux DevTools state is sanitized in dev (`store-sanitizer.ts`).

## Cross-cutting

- **HTTP headers:** `HeaderInterceptors` reads the bearer token from the session slice and `x-app-id` from `AppContextService`; do not set these per request. (The 401 auto-logout path is commented out pending backend auth.)
- **Auth/session:** `src/app/core/auth/` (Supabase OAuth, user/org sync); session state is the single source of truth, persisted by `session.persistence.ts`. Logout orchestration is `core/auth/logout.service.ts`.
- **Branding:** `BrandingService` paints `--ds-*`/`--mc-*` CSS variables at runtime per organization.
- **Service worker:** disabled; `main.ts` + `index.html` unregister legacy SWs and clear caches (guarded by `mw-sw-cleanup-v1`). Don't re-enable without coordinating both.

## Identity and tenancy (target)

```mermaid
flowchart LR
  User[IAM user one identity]
  User --> Org[Organization space admin teacher student]
  User --> Creator[Creator space independent teacher]
  User --> Browse[Catalog learner public and paid courses]
  Org --> CoursesO[Org courses public private]
  Creator --> CoursesC[Indie courses public private]
```

- **IAM:** login, user profile, organization **accounts** (no learning permission matrix).
- **Logic:** roster (`user_roles`), teacher↔student links, courses (`access`, pricing), effective permissions.
- **UI:** active org from `session` + org picker; future creator context for indie teachers.

## Deploy

Production build (`environment.prod.ts`) → `dist/majestic-warhorse` → Cloudflare Workers static assets with SPA fallback via `wrangler deploy`.