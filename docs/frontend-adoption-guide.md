# Frontend adoption guide (AdminPlease patterns)

Last verified: 2026-12-01.

**Self-contained reference.** Everything needed to adopt AdminPlease frontend patterns is in **this file**, plus optional **`backend-adoption-guide.md`** in the same folder for the Encore server. You do not need other repo READMEs or Cursor rules to apply this guide. Version numbers match `frontend/package.json` when this document was last verified.

---

## 1. Technology stack

| Layer | Choice | Version / notes |
| ----- | ------ | ---------------- |
| Runtime | Node.js | ≥ 24.18.0 |
| Monorepo | Nx | 22.7.x |
| Framework | Angular | 21.2.x (standalone components only) |
| Language | TypeScript | ~5.9.3 |
| Change detection | OnPush | Default for new components |
| Local UI state | Angular Signals | `signal()`, `computed()`, `input()`, `output()`, `model()` |
| Shared app state | NgRx | Store, Effects, Entity 21.1.x |
| Async streams | RxJS | 7.8.x; `toSignal()` / `toObservable()` at boundaries |
| CSS | Tailwind CSS | 4.2.x + semantic design tokens |
| Complex widgets | PrimeNG | 21.1.x + PrimeIcons 7.x + `@primeng/themes` |
| Mobile | Capacitor | 8.3.x (iOS/Android) |
| Unit tests | Vitest | 4.1.x + `@analogjs/vitest-angular` |
| E2E | Playwright | 1.60.x |
| Auth (client) | Better Auth | 1.7.x + `@better-auth/passkey`, `@simplewebauthn/browser` |
| API types | Encore-generated client | Output: `frontend/libs/shared-services/src/client/client.ts` |

**Generate the API client after backend contract changes** (from repo root):

```bash
npm run gen --prefix backend
```

That runs Encore client generation and `frontend/scripts/postprocess-encore-client.mjs` (renames reserved `delete` namespace). **Never hand-edit** the generated client.

---

## 2. Repository layout

```text
frontend/
  apps/
    web/                    # Desktop dashboard, SSG public pages
      src/app/
        features/<domain>/   # Product screens (page, table, popup)
        components/         # Domain-neutral chrome (MUST NOT import features/)
        pages/              # Shell routes (e.g. dashboard)
        styles/             # Shared Tailwind class string modules (*.classes.ts)
    mobile/                 # Capacitor app, native plugins, mobile shell
  libs/
    shared-services/        # NgRx, facades, Encore client, auth/crypto helpers
    shared-ui/              # UI shared by web + mobile when both need the same widget
  e2e/                      # Playwright (auth, web-accessibility)
  styles/                   # theme.css, base.css, shared tokens (both apps import)
```

**Dependency rules (enforce in lint/review):**

```text
web  ──┬──> shared-ui ──> shared-services
       └──────────────> shared-services

mobile ──┬──> shared-ui
         └──────────────> shared-services
```

- Web and mobile **never** import each other.
- `shared-services` **never** imports `shared-ui`.
- App `components/` **never** imports `features/`.

**TypeScript path aliases** (`frontend/tsconfig.json`):

| Alias | Resolves to |
| ----- | ----------- |
| `@shared-services` | `libs/shared-services/src/index.ts` |
| `@shared-services/*` | `libs/shared-services/src/*` |
| `@shared-ui` | `libs/shared-ui/src/index.ts` |
| `@shared-ui/*` | `libs/shared-ui/src/*` |
| `@web-app/*` | `apps/web/src/app/*` |

---

## 3. Feature-first structure (web)

Each product domain:

```text
features/<name>/
  <singular>-page/          # Route host, list chrome, split shell
  <plural>-table/           # Entity list (tasks-table, vendors-table, …)
  <singular>-popup/         # Row overlay (optional)
  <name>.routes.ts          # lazy routes
  README.md                 # Behavior + Last verified date when maintained
```

**Where code belongs:**

| Path | Owns |
| ---- | ---- |
| `features/<name>/` | Domain rules, tables, popups, feature facades wired in app |
| `components/` | Tables frames, split panes, popups chrome, inputs, filters — no product rules |
| `libs/shared-ui/` | Cross-app components (task list view, auth widgets, …) |
| `libs/shared-services/` | NgRx features, facades, HTTP services used from effects |

**Embed rule:** A popup may embed another feature’s `*-table`; do not copy-paste table logic.

---

## 4. State management (mandatory call path)

```text
component → facade → store → effect → feature HTTP service → API
```

### What each layer may do

| Layer | Allowed | Forbidden |
| ----- | ------- | --------- |
| Component | Call facade; `toSignal(facade.x$)`; local `signal()`/`computed()` | `Store`, actions, effects, generated client, `loadX()`, `ensureLoaded()` |
| Facade | `select` + `dispatch` (create/update/delete, setFilter, …) | HTTP, generated client |
| Effect | Call feature `*.service.ts`, dispatch results | — |
| Feature HTTP service | Encore client / fetch | Called only from effects (not facade) |

### When data loads (components never start fetches)

| Trigger | Behavior |
| ------- | -------- |
| Session/account can load | Lifecycle effect loads **catalogs** once; clears on logout/switch |
| Filter/query change | Table effect reloads that table’s page |

Forbidden in components:

```typescript
// BAD
this.taskFacade.loadTasks();

// GOOD — effect already loaded when filter changed
readonly rows = toSignal(this.taskFacade.bindTableRows$(filterKey), { initialValue: [] });
```

### Signals vs NgRx

| Need | Use |
| ---- | --- |
| Dialog open, inline edit, hover | `signal()` in component |
| Derived UI | `computed()` |
| Shared dashboard entity/list state | Existing NgRx + facade |
| Search debounce, cancel, websockets | RxJS / effects |

**Do not** adopt by default: `@ngrx/signals`, SignalStore, ComponentStore, `@ngrx/router-store`.

**RxJS operator semantics (preserve when editing):**

| Operator | Use when |
| -------- | -------- |
| `switchMap` | Latest wins, cancel prior (typeahead) |
| `exhaustMap` | Ignore while in-flight (submit) |
| `concatMap` | Strict ordering |
| `mergeMap` | Concurrent work (bound concurrency) |

Use `takeUntilDestroyed()` for subscriptions in components.

### Store patterns worth copying (shared-services)

- **Catalog vs table:** Catalogs load once per account; tables keyed by filter with cursor pagination.
- **`bindTable(filterKey)`:** One memoized snapshot: rows, loading, error, continuation.
- **Pending field writes:** Optimistic UI with rollback on failure.
- **Deferred filter prune:** ~3s after edit before hiding row that no longer matches filter.
- **Account lifecycle:** Clear caches on logout, board switch, lock.

---

## 5. Angular component conventions

- **Standalone only**; `inject()` for DI; `private` prefix on private members.
- New work: `input()`, `output()`, `model()`; `@if` / `@for` / `@switch` in templates.
- **Typed reactive forms** + Angular validators for UI; server validates API bodies.
- **OnPush** on new components.
- Trust boundaries: validate localStorage, Capacitor bridges, deep links before state — no `as any`.

**Forms:** `FormGroup` / `FormControl` + `Validators.*`; errors via `touched`/`invalid` + accessible messages.

---

## 6. Styling and themes

**Direction:** Tailwind utilities for layout/spacing; semantic tokens for colors; PrimeNG for heavy controls; minimal global CSS.

**Token flow:**

1. `--theme-*` in `frontend/styles/theme.css`
2. Exposed to Tailwind as `bg-page`, `bg-surface`, `text-content`, `border-divider`, etc.
3. Templates use semantic utilities — avoid raw `text-slate-*` / `bg-gray-*` on web.

**Typography (dashboard):** Scale `--text-ui-2xs` (11px) through `--text-ui-lg` (20px); use matching utilities (`text-ui-base` = 14px body).

**Web restrictions (new code):**

- No new `*.component.scss`, `::ng-deep`, `:host-context`
- PrimeNG / overlay CSS → `apps/web/src/styles.scss` or `tailwind.css`
- Repeated chrome → small modules like `app/styles/filter-panel-chrome.classes.ts`

**Themes:** light, dark, black — check new foreground/background pairs in all three.

---

## 7. Web UI pattern library (dashboard)

### Table stack (`components/table/`)

| Component | Role |
| --------- | ---- |
| `table-frame` | Shell; `layout`: `extended` \| `compact` |
| `table-header` | Columns; `mode`: `filter` \| `sort-only` \| `none` |
| `table-content` | `#bodyTemplate`, `#addRowTemplate` |
| `saved-filter-chips/` | Chip strip on list pages |
| `selection-bar/` | Bulk selection actions |

Feature tables (`features/*/…-table`) bind store: facade `bindTable(filterKey)` → rows, loading, next page.

### Split list / detail

| Component | Role |
| --------- | ---- |
| `side-compact-view` | ~30%/70% master–detail frame |
| `side-table-panel` | List card; `[paneHeader]` / `[paneFooter]` |
| `split-feature-header` | Accent list bar (title, filters, archive) |
| `split-pane-search` | Footer search in list pane |

### Overlays

| Component | Role |
| --------- | ---- |
| `popup-panel` | Overlay host |
| `popup-side-panel` / `popup-main-panel` | Standard two-column popup chrome |

### Input chrome

- `components/input-display/` — read-only + edit field display (text, textarea, pills, …)
- `components/inputs/` — dropdown shell, selects, filters, date-input

### Filter dropdown contract (do not duplicate styles)

| Piece | Owner |
| ----- | ----- |
| Panel search input | `FILTER_PANEL_SEARCH_*` in `filter-panel-chrome.classes.ts` |
| Entity option rows | `FILTER_ENTITY_OPTION_ROW_CLASS` + `filterEntityOptionStateClasses()` |
| Generic options | `basic-filter` selected classes |
| Shell | `reusable-dropdown` |

---

## 8. Accessibility (web, WCAG 2.1 AA targets)

- Icon-only buttons: `aria-label` or visible text; decorative icons `aria-hidden="true"`.
- Skip link → `#main-content`; **Esc** closes top overlay only.
- Tables: keyboard navigation for cells, row open, edit cancel; focus ring `.ap-keyboard-focus` / `ring-[var(--color-focus)]` in all themes.
- Dialogs: focus trap, restore focus to trigger on close.
- Landmarks: `main`, `nav`; logical heading order.
- Scripts (when used in repo): `npm run validate:web-a11y`, theme contrast validator, optional Playwright axe on golden routes.

---

## 9. Testing

| Command | Purpose |
| ------- | ------- |
| `cd frontend && npm run test:web` | Web Vitest |
| `npm run test:auth` | Auth-focused Vitest + coverage |
| `npm run e2e:auth` | Playwright auth |
| `npm run e2e:auth:integration` | Full stack auth (starts backend harness) |
| `npm run typecheck:apps` | `ngc --noEmit` web + mobile |
| `npm run build:web` | Production web build |

Specs: prefer `vi` / `webMockFn`; Vitest config at `apps/web/vitest.config.mts`.

---

## 10. Development commands

```bash
# Install (from repo root)
npm ci --prefix frontend

# Dev servers
npm run web                 # Web (HTTPS/proxy per scripts/dev)
npm run mobile-browser      # Mobile in browser

# Checks
cd frontend
npm run typecheck
npm run build:web
npm run test:auth
npx nx build mobile --configuration=production
```

**Workspace root:** Always run npm/Nx from `frontend/` so `node_modules` resolves.

---

## 11. Complete `dependencies` (frontend/package.json)

| Package | Version | Typical use |
| ------- | ------- | ------------- |
| `@adminplease/native-core` | `file:apps/mobile/...` | Custom Capacitor plugin (mobile) |
| `@angular/animations` | 21.2.25 | Animations |
| `@angular/cdk` | 21.2.14 | Overlay, a11y |
| `@angular/common` | 21.2.25 | Core |
| `@angular/compiler` | 21.2.25 | Core |
| `@angular/core` | 21.2.25 | Core |
| `@angular/forms` | 21.2.25 | Reactive forms |
| `@angular/platform-browser` | 21.2.25 | DOM |
| `@angular/platform-browser-dynamic` | 21.2.25 | Bootstrap |
| `@angular/platform-server` | 21.2.25 | SSR (web) |
| `@angular/router` | 21.2.25 | Routing |
| `@angular/ssr` | 21.2.29 | Static prerender (web) |
| `@better-auth/passkey` | ^1.7.14 | Passkey client |
| `@capacitor-mlkit/barcode-scanning` | 8.2.1 | QR/barcode (mobile) |
| `@capacitor/android` | ^8.3.0 | Native Android |
| `@capacitor/app` | ^8.1.0 | App lifecycle |
| `@capacitor/browser` | ^8.0.3 | In-app browser |
| `@capacitor/camera` | ^8.2.0 | Camera |
| `@capacitor/core` | ^8.3.0 | Capacitor core |
| `@capacitor/device` | ^8.0.2 | Device info |
| `@capacitor/file-viewer` | ^2.0.2 | Open files |
| `@capacitor/filesystem` | ^8.1.2 | Files |
| `@capacitor/geolocation` | ^8.2.0 | GPS |
| `@capacitor/haptics` | ^8.0.2 | Haptics |
| `@capacitor/ios` | ^8.3.0 | Native iOS |
| `@capacitor/keyboard` | ^8.0.5 | Keyboard |
| `@capacitor/push-notifications` | ^8.0.3 | Push |
| `@capacitor/status-bar` | ^8.0.2 | Status bar |
| `@capawesome/capacitor-file-picker` | ^8.0.2 | File picker |
| `@capgo/capacitor-document-scanner` | ^8.3.26 | Document scan |
| `@capgo/capacitor-passkey` | ^8.4.0 | Native passkeys |
| `@capgo/capacitor-share-target` | ^8.0.42 | Share intent |
| `@ckeditor/ckeditor5-angular` | ^11.1.2 | Rich text (web mail) |
| `@jsverse/transloco` | ^7.6.1 | i18n |
| `@ngrx/effects` | ^21.1.0 | Side effects |
| `@ngrx/entity` | ^21.1.0 | Entity adapters |
| `@ngrx/store` | ^21.1.0 | Store |
| `@ngrx/store-devtools` | ^21.1.0 | DevTools |
| `@primeng/themes` | ^21.0.4 | PrimeNG theming |
| `@simplewebauthn/browser` | ^9.0.1 | WebAuthn |
| `@tailwindcss/postcss` | ^4.2.2 | Tailwind 4 PostCSS |
| `@zxing/browser` | ^0.1.5 | QR decode |
| `@zxing/library` | ^0.21.3 | QR decode |
| `argon2-browser` | ^1.18.0 | KDF (browser crypto flows) |
| `better-auth` | ^1.7.14 | Auth client |
| `cbor-web` | ^10.0.12 | CBOR |
| `ckeditor5` | 48.5.3 | Editor core |
| `countries-and-timezones` | ^3.9.0 | Locale |
| `country-codes-list` | ^2.0.0 | Dial codes |
| `country-telephone-data` | ^0.6.3 | Phone metadata |
| `currency-codes` | ^2.2.0 | ISO currency |
| `dompurify` | ^3.4.11 | HTML sanitize |
| `emoji-picker-element` | ^1.29.1 | Emoji UI |
| `exceljs` | ^4.4.0 | Spreadsheets (web) |
| `ibantools` | ^4.5.2 | IBAN |
| `jszip` | ^3.10.1 | Zip |
| `libphonenumber-js` | ^1.13.8 | Phone format/validate |
| `libsodium-wrappers-sumo` | ^0.8.2 | Client crypto |
| `lodash` | ^4.18.1 | Utilities (sparingly) |
| `ng2-pdf-viewer` | ^10.4.0 | PDF view |
| `ngx-device-detector` | ^11.0.0 | Device hints (web) |
| `opentype.js` | ^2.0.0 | Fonts |
| `pdf-lib` | ^1.17.1 | PDF manipulation |
| `postcss` | ^8.5.25 | CSS pipeline |
| `prettier` | ^3.8.1 | Format |
| `primeicons` | ^7.0.0 | Icons |
| `primeng` | ^21.1.5 | UI kit |
| `rxjs` | ^7.8.2 | Streams |
| `simple-icons` | ^16.15.0 | Brand icons |
| `tailwindcss` | ^4.2.2 | Utilities |
| `three` | ^0.184.0 | 3D (select features) |
| `tslib` | ^2.8.1 | TS helpers |
| `typescript-eslint` | ^8.58.1 | (also used in tooling) |
| `uuid` | ^11.1.1 | IDs |
| `zone.js` | ~0.16.1 | Angular zone |
| `zxing-wasm` | 3.1.6 | WASM QR |

---

## 12. Complete `devDependencies` (frontend/package.json)

| Package | Version | Role |
| ------- | ------- | ---- |
| `@analogjs/vite-plugin-angular` | ^2.8.0 | Vitest + Angular |
| `@analogjs/vitest-angular` | ^2.8.0 | Vitest + Angular |
| `@angular/build` | 21.2.29 | Application builder |
| `@angular-devkit/build-angular` | 21.2.29 | Build toolkit |
| `@angular-devkit/core` | 21.2.29 | CLI core |
| `@angular/cli` | 21.2.29 | CLI |
| `@angular/compiler-cli` | 21.2.25 | AOT compiler |
| `@capacitor/assets` | ^3.0.5 | Icons/splash |
| `@capacitor/cli` | ^8.3.0 | Capacitor CLI |
| `@eslint/js` | ^9.39.5 | ESLint flat config |
| `@nx/angular` | ^22.7.12 | Nx Angular plugin |
| `@nx/eslint` | ^22.7.12 | Nx lint |
| `@nx/eslint-plugin` | ^22.7.12 | Nx ESLint rules |
| `@nx/jest` | ^22.7.12 | Jest executor (legacy) |
| `@nx/js` | ^22.7.12 | JS/TS projects |
| `@nx/workspace` | ^22.7.12 | Nx core |
| `@playwright/test` | ^1.60.0 | E2E |
| `@types/argon2-browser` | ^1.18.4 | Types |
| `@types/country-telephone-data` | ^0.6.3 | Types |
| `@types/jasmine` | ~5.1.15 | Types |
| `@types/jest` | ^30.0.0 | Types |
| `@types/lodash` | ^4.17.24 | Types |
| `@types/node` | ^24.0.0 | Types |
| `@types/three` | ^0.184.1 | Types |
| `@vitest/coverage-v8` | ^4.1.12 | Coverage |
| `angular-eslint` | ^21.4.0 | Angular lint |
| `eslint` | ^9.39.4 | Lint |
| `eslint-plugin-unused-imports` | ^4.4.1 | Lint |
| `globals` | ^17.9.0 | ESLint env |
| `jasmine-core` | ~5.13.0 | Karma/Jasmine (legacy) |
| `jest` | ^30.4.2 | Jest (Nx legacy) |
| `jest-environment-jsdom` | ^30.4.1 | Jest DOM |
| `jest-preset-angular` | ^16.1.5 | Jest Angular |
| `jsdom` | ^30.0.1 | DOM in tests |
| `karma` | ~6.4.4 | Karma (legacy) |
| `karma-chrome-launcher` | ~3.2.0 | Karma |
| `karma-coverage` | ~2.2.1 | Karma |
| `karma-jasmine` | ~5.1.0 | Karma |
| `karma-jasmine-html-reporter` | ~2.2.0 | Karma |
| `nx` | ^22.7.12 | Nx CLI |
| `ts-jest` | ^29.4.9 | Jest TS |
| `ts-node` | ^10.9.2 | TS execution |
| `typescript` | ~5.9.3 | Language |
| `vite` | ^7.3.6 | Vitest bundler |
| `vitest` | ^4.1.12 | Test runner |

**Postinstall:** `node apps/mobile/scripts/patch-qr-scanner-native.mjs` (ML Kit scanner patch).

---

## 13. Web vs mobile package emphasis

| Area | Web-primary packages | Mobile-primary packages |
| ---- | -------------------- | ------------------------ |
| Rendering | `@angular/ssr`, `@angular/platform-server`, `ckeditor5`, `exceljs`, `three` | — |
| Native | — | All `@capacitor/*`, `@capgo/*`, `@capawesome/*`, `@adminplease/native-core`, `@capacitor-mlkit/barcode-scanning` |
| Auth | `@simplewebauthn/browser` | `@capgo/capacitor-passkey` |
| Scanning | `@zxing/*` (fallback) | ML Kit + zxing-wasm |
| Shared | Angular core, NgRx, PrimeNG, Tailwind, better-auth, libphonenumber, libsodium | Same shared libs |

---

## 14. Greenfield scaling

| Full AdminPlease | Start smaller |
| ---------------- | ------------- |
| Web + mobile + E2EE | Web only first |
| Full NgRx dashboard | One feature store; keep facade boundary |
| Split + popup everywhere | List + detail route or single popup |
| Three themes | One theme + tokens |
| SSG public pages | CSR until marketing needs SSG |

---

## 15. Phase plan

**Phase 1:** Nx + Angular + Tailwind + PrimeNG + facades + generated client + Vitest.

**Phase 2:** NgRx tables, `table-frame`, filters, optional split view.

**Phase 3:** Capacitor app + `shared-ui`/`shared-services` + native plugins as needed.

**Phase 4:** A11y CI guards, Playwright smoke, bundle analysis.

---

## 16. Pairing with backend

- Backend exposes Encore `api()` with typed request/response; frontend **never** bypasses facades to call HTTP.
- Regenerate client after API changes: `npm run gen --prefix backend`.
- Session/auth flows: server owns sessions; client uses Better Auth client + guards — see backend adoption guide for server auth stack.

For backend architecture, packages, and Encore patterns in the same standalone style, use **`backend-adoption-guide.md`** in this directory.