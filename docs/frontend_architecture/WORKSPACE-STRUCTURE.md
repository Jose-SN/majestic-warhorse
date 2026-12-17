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
      store/              NgRx slices and facades
      services/           api-service/ (one service per backend domain)
      core/ shared/ models/ constants/ interceptors/
    src/environments/  src/assets/  src/tailwind.css  src/animations.css
  mobile/                 (planned) Capacitor app for Android and iOS
  desktop/                (planned) desktop app
libs/
  shared-ui/              presentational components, no knowledge of any app
  shared-services/        framework-level services, no knowledge of any app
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
libs  X  apps, pages, store, api-service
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

## Moving the data layer into libs/shared-services

`store/` (192 files) and `services/api-service/` (39 files) still live in the web app, so a second app would have to copy them. They move to `libs/shared-services` in steps, because they import app code. Progress:

| Step | Status | Notes |
| ---- | ------ | ----- |
| `environment` through `APP_ENVIRONMENT` | Done | Every service, effect and interceptor reads `injectEnvironment()`. Only `AppModule` and `AppComponent` import `environment.ts` directly. Specs use `provideTestEnvironment()` or `provideAppTesting()`. |
| Plain models and types | Done (15 files) | In `libs/shared-services/src/models/` (`user`, `organization`, `course`, `questionnaire`, `auth`, `branding`). |
| Small helpers | Done | `session-role.util`, `user-mapper.util` (in `utils/`), `toaster-info`, `toaster.model` (in `toaster/`). |
| Split `CommonService` | To do | 37 of the data layer's remaining imports are this one file. It mixes API error handling, session state, toasts and dialogs. The dialog part needs `@shared-ui`, which `shared-services` may not import, so it must be separated. |
| Move `store/` and `api-service/` | Last | They now import only 7 app files: `common.service`, `app-context.service`, `assign-teacher.service`, `shared/api-service/common-api.service` and the two `core/auth/*-oauth.service` files. All of them depend only on the data layer, so they move in the same change. After the `CommonService` split the move is a rename plus an import rewrite. |

After that, `components/` can gain a `features/` folder for product domains, as in the reference, with `components/` kept free of domain logic.

A new app provides its own settings:

```ts
providers: [{ provide: APP_ENVIRONMENT, useValue: environment }]
```
