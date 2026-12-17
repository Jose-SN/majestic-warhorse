# Tech stack

What this repo actually uses (from `package.json`, `angular.json`, `wrangler.jsonc`). Versions move; check `package.json` for exact pins.

## Framework and language

- **Angular 21** (`@angular/core` ~21.2) — NgModule-based bootstrap (`AppModule`), with individual components marked `standalone` and imported into the module. TypeScript `strict`.
- **RxJS 7** for streams; Angular Signals for local UI state.
- Build: legacy `@angular-devkit/build-angular:browser` builder (webpack). Node 20–24, npm 10.9.2.

## State

- **NgRx** `@ngrx/store` + `@ngrx/effects` (+ `store-devtools` in dev). Feature slices in `src/app/store/` follow the actions / reducer / effects / selectors / **facade** / state pattern; `store/iam/` is the reference. Only the `session` slice is persisted (to session/local storage via a meta-reducer).

## UI

- **Angular Material + CDK** for components.
- **Tailwind CSS v4** (`@tailwindcss/postcss`, `.postcssrc.json`, `src/tailwind.css`) bridged to the `--ds-*` design tokens; preflight disabled. See [DESIGN.md](DESIGN.md) and [STYLING.md](STYLING.md).
- Design tokens / theming in `src/styles/` (`_design-system.scss`, `_themes.scss`, `_variables.scss`).
- `ngx-toastr` (toasts), `ngx-spinner` (loading), `angular-star-rating` / `css-star-rating` (ratings), `particles.js` (auth-route décor via `ParticleComponent` dynamic `import()` — not an `angular.json` script).

## Auth and backends

- **Supabase** (`@supabase/supabase-js`) for OAuth (Google, PKCE) — `src/app/core/auth/`.
- Two REST backends, configured in `src/environments/`: `iamApi` (identity/orgs/applications) and `majesticWarhorseApi` (Logic: courses, roster, library, AI chat proxy). HTTP headers injected by `HeaderInterceptors`.

## Mobile (scaffolded, not a priority yet)

- **Capacitor** deps present (`@capacitor/core`, `android`, `app`, `browser`, `keyboard`, `status-bar`, `cli`). Mobile is the next priority; conventions in [`.cursor/rules/mobile.mdc`](.cursor/rules/mobile.mdc).

## Testing and tooling

- **Karma + Jasmine** via `ng test` (Chrome). `angular-eslint` for lint; Prettier for formatting.

## Build and deploy

- **Cloudflare Workers** static assets + SPA fallback (`wrangler.jsonc`), deployed with **Wrangler** (`npm run deploy:cloudflare`). Angular service worker intentionally disabled.
