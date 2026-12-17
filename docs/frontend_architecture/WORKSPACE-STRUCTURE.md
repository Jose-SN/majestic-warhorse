# Workspace structure

Last verified: 2026-12-17.

How the frontend repository is organized and how Android, iOS and desktop apps will join the web app. It follows the layout in [`project-x-reference/app-structure.md`](../project-x-reference/app-structure.md), using the Angular CLI instead of Nx.

## Layout

```text
apps/
  web/                    the released app (Angular, Cloudflare Workers)
    src/app/
      pages/              route components
      components/         reusable app components
        layout/           sidebar, footer, phone bottom nav
      core/ shared/ models/ constants/ interceptors/
    src/environments/  src/assets/  src/tailwind.css  src/animations.css
  mobile/                 (planned) Capacitor app for Android and iOS
  desktop/                (planned) desktop app
libs/
  shared-ui/              presentational components, no knowledge of any app
  shared-services/        framework-level services, no knowledge of any app
    src/store/            NgRx slices and facades (192 files)
    src/api-service/      one HTTP client per backend domain
    src/core/             app context, OAuth clients, assign-teacher service
    src/models/ utils/ user-context/ environment/ activity/ ...
styles/                   global SCSS and design tokens, used by every app
e2e/                      Playwright
android/                  Capacitor Android project
```

## Import aliases

| Alias | Points to |
| ----- | --------- |
| `@shared-ui`, `@shared-ui/*` | `libs/shared-ui/src` |
| `@shared-services`, `@shared-services/*` | `libs/shared-services/src` |
| `@web-app/*` | `apps/web/src/app/*` |
| `@web-env/*` | `apps/web/src/environments/*` |
| `@web-testing/*` | `apps/web/src/testing/*` |

Each future app gets its own prefix (`@mobile-app/*`, `@desktop-app/*`) so imports always say which app they belong to. Sass files use `@use 'styles/index'` (an include path in `angular.json`), so they do not depend on folder depth.

## Dependency rules

```text
apps/web  ->  @shared-ui  ->  @shared-services
apps/mobile  ->  @shared-ui  ->  @shared-services
apps/web  X  apps/mobile  X  apps/desktop      (apps never import each other)
shared-services  X  shared-ui                  (services never import components)
libs  X  apps, pages
shared-ui  X  shared-services/store, api-service, core   (components take data through inputs)
```

ESLint enforces these in `eslint.config.js`. Anything two apps need goes into a library, never one app into another.

## Platform plan

- **Web** ships first from `apps/web`.
- **Android and iOS** run in Capacitor. Today `capacitor.config.ts` wraps the web build (`dist/majestic-warhorse`). When the phone app needs its own screens, add `apps/mobile` with its own shell, routes and native adapters (`platform/`), and point `webDir` at its build.
- **Desktop** gets `apps/desktop` once the technology is chosen (Electron or Tauri around the web build, or its own Angular app).

Native behaviour (status bar, keyboard, deep links, secure storage) lives in an adapter service per app, never in shared code behind an `if (isNative)` check.

## Adding an app

1. Add a project to `angular.json` with its own `root`, `sourceRoot`, build and test targets, and an alias in `tsconfig.json`.
2. Import only from `@shared-ui` and `@shared-services`. Lint fails on anything else.
3. Reuse the styles by listing `styles/styles.scss` and the shared Tailwind entry in its `styles` array.
4. Add a CI job and a `README.md` with a `Last verified` date.

## The data layer lives in libs/shared-services

`store/` and `api-service/` moved out of the web app so `apps/mobile` and `apps/desktop` can reuse them. Import them through the deep alias, for example `@shared-services/store/iam/iam.facade` or `@shared-services/api-service/courses-api.service`. They are not in the `@shared-services` barrel, which keeps it small and avoids name clashes between slices.

How it got there, in order:

1. The environment became the `APP_ENVIRONMENT` token. Every service, effect and interceptor reads `injectEnvironment()`, and each app provides the values. Specs use `provideTestEnvironment()` or `provideAppTesting()`.
2. Plain models and helpers moved into `models/`, `utils/` and `toaster/`.
3. `CommonService` was split. `handleHttpError` and `UserContextService` (user, roster and permission state) are in the lib. `DialogService` (popups, uses `@shared-ui`) stays in `apps/web/src/app/shared/services`. `CommonService` keeps app-only helpers and delegates user state to `UserContextService` until its callers are migrated.
4. `store/`, `api-service/` and the files that only they use (`core/app-context.service`, `core/auth/user-oauth.service`, `core/auth/organization-oauth.service`, `core/assign-teacher.service`, `api-service/common-api.service`) moved into the lib.

Things to know:

- A native app provides its own `APP_ENVIRONMENT` value and registers the store with `provideStore(reducers)` from `@shared-services/store/app.state`.
- `shared-ui` may not import `@shared-services/store`, `api-service` or `core`. ESLint enforces it.
- Specs in the lib still import `@web-testing/app-test-providers` and `@web-env/environment` for the test environment. ESLint allows this in specs. A native app that wants to run these specs needs its own equivalent.
