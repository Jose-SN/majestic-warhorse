# AdminPlease repository structure

Last verified: 2026-12-01.

**Self-contained map** of how this monorepo is organized: folders, deployable units, and where major product code lives. Stack: **Angular 21** (web + Capacitor mobile) + **Encore.ts** backend + **PostgreSQL** (Prisma) + **Redis**.

---

## 1. Top-level layout

```text
AdminPlease/                          # Git monorepo root
├── README.md                         # Quick start, branch flow
├── AGENTS.md                         # Engineering policy entry (Cursor/Codex)
├── package.json                      # Root orchestration (install:all, dev:*, gen:client)
├── eslint.config.shared.mjs          # Shared ESLint baseline (frontend Docker build copies this)
├── lefthook.yml                      # Git hooks (preflight, etc.)
├── .nvmrc                            # Node 24 LTS
├── .cursor/rules/                    # Project engineering rules (.mdc)
├── .github/workflows/                # CI/CD (path-filtered per stack)
├── scripts/                          # Cross-repo dev, preflight, auth-architecture checks
├── nginx/                            # Local/dev reverse proxy configs
├── docs/                             # Architecture & audits (this file lives here)
├── frontend/                         # Nx workspace — web, mobile, libs
├── backend/                          # Encore app — api + background services
├── tools/                            # Small repo tools (e.g. vitest-shim)
└── apps/                             # Ancillary / tooling paths (not the main Angular apps)
```

**Primary product code:** `frontend/` and `backend/`. Root `package.json` wires install and dev commands; each stack has its own `package-lock.json`.

---

## 2. Runtime architecture (logical)

```mermaid
flowchart LR
  subgraph clients [Clients]
    Web[Web browser]
    Mobile[Capacitor iOS/Android]
  end
  subgraph frontend [frontend/]
    WebApp[apps/web]
    MobApp[apps/mobile]
    SS[libs/shared-services]
    SU[libs/shared-ui]
  end
  subgraph backend [backend/]
    API[services/api]
    BG[services/background]
    SH[shared/]
  end
  subgraph data [Data]
    PG[(PostgreSQL)]
    RD[(Redis)]
  end
  Web --> WebApp
  Mobile --> MobApp
  WebApp --> SS
  MobApp --> SS
  WebApp --> SU
  MobApp --> SU
  SS -->|Encore client| API
  API --> SH
  BG --> SH
  SH --> PG
  SH --> RD
  API -->|Encore RPC| BG
```

| Process | Package path | Default local port | Role |
| ------- | ------------ | ------------------ | ---- |
| Encore `api` | `backend/services/api/` | 4000 (via launcher) | Board HTTP, Better Auth, WebSockets, domain APIs |
| Encore `background` | `backend/services/background/` | Loopback to `api` revision | Mail worker, transactional email, AV/thumbnails, crons |
| Web dev | `frontend/apps/web/` | 4200 (varies: localhost / LAN TLS) | Dashboard + prerendered public pages |
| Mobile dev | `frontend/apps/mobile/` | Capacitor browser / native | Same product, mobile shell |

**Generated API client (do not hand-edit):** `frontend/libs/shared-services/src/client/client.ts` — produced by `npm run gen --prefix backend`.

**Generated Prisma client:** under `backend/shared/prisma/generated/` — from `shared/prisma/schema/`.

**Generated Encore internals:** `backend/encore.gen/` (wrappers, etc.).

---

## 3. Backend (`backend/`)

```text
backend/
├── package.json                      # encore.dev, prisma, vitest scripts
├── encore.app / encore.app.template  # Encore app config (IP from template)
├── vitest.config.ts                  # unit project + FEATURE_GATES
├── infra-config/                     # GCP / OpenTofu (staging, cron, SQL lifecycle)
├── scripts/                          # db:prepare, cutover, integration runners
├── test/                             # Harness docs, integration, mocks
├── certs/                            # Local TLS / dev certs where applicable
├── data/                             # Reference/static data used by scripts
│
├── services/
│   ├── api/                          # Encore service name: "api" (ONLY encore.service.ts here)
│   └── background/                   # Encore service name: "background"
│
└── shared/                           # Cross-service adapters (features → shared)
    ├── prisma/
    │   ├── schema/                   # Multi-file Prisma models
    │   ├── migrations/               # SQL migration history
    │   └── generated/                # Prisma client output
    ├── database.ts                   # Singleton Prisma + pg pools
    ├── middleware/                   # Request context, tenant, key possession
    ├── cache/redis/
    ├── observability/
    ├── rate-limit/
    ├── permissions/
    ├── mail/ cloud-storage/ vendor/ task/ document/ …
    └── (see section 3.3)
```

### 3.1 `services/api/` modules

Single Encore service. Domain features are **folders**, not nested Encore services.

| Folder | Purpose |
| ------ | ------- |
| `accounts/` | Board subscribe, join |
| `auth/` | Better Auth, OTP, passkey, OAuth, QR login, Encore Gateway |
| `encryption/` | Device keys, escrow, wraps, attestation, recovery |
| `cloud-storage/` | Drive / OneDrive / Dropbox HTTP |
| `features/` | Domain HTTP APIs (see table below) |
| `google-api/` | Address validation, Places |
| `health/` | `/health`, `/health/ready` |
| `logo/` | Logo search / upload |
| `notifications/` | Preferences, scheduled brief |
| `platform/` | Catalogs, super-admin, maintenance, version gates |
| `push/` | Device tokens, APNs |
| `roles/` | Custom roles |
| `seed/` | Dev/bootstrap data |
| `settings/` | Board + user settings |
| `socket/` | Realtime stream host |
| `typesense/` | Search suggestions |
| `users/` | Member directory |
| `resource-limits.ts` | Side-effect import of all `*.rate-limit.ts` + metrics |

### 3.2 `services/api/features/` (domain APIs)

| Feature folder | Domain |
| -------------- | ------ |
| `bank/` | Bank accounts |
| `contact/` | Contacts, import |
| `credential/` | Passwords / credentials |
| `credit-card/` | Credit cards |
| `document/` | Files / documents |
| `file-kind/` | MIME kind catalog |
| `mail/` | Mailbox connect, sync, send |
| `profile/` | Profiles, groups |
| `saved-filters/` | Saved filter definitions |
| `status/` | Task/mail status catalog |
| `task/` | Tasks |
| `topic/` | Profile topics |
| `upload/` | Upload finalize (API side) |
| `vendor/` | Companies / vendors |

Typical feature file set: `*.controller.ts`, `*.service.ts`, `*.errors.ts`, `*.rate-limit.ts`, `*-encore-metrics.ts`, `permissions-*.ts`, optional `socket-*.service.ts`, `tests/`, `README.md`.

### 3.3 `services/background/` modules

| Folder | Purpose |
| ------ | ------- |
| `email/` | Transactional email (Graph); internal `/email/*` |
| `mail-worker/` | IMAP sync, ingest, operational crons |
| `upload/` | Post-upload enqueue (ClamAV, thumbnails) |
| `cloud-storage-sync/` | Drive index sync, webhooks |
| `cloud-storage-token-refresh/` | OAuth token refresh cron |
| `document-expiry/` | Expiry notifications |
| `soft-delete-purge/` | Purge soft-deleted rows |
| `storage-metering-repair/` | Metering reconciliation |
| `file-type/` | Background file-type batch work |
| `jobs/` | Vendor / operator job batches |
| `health/` | `/background/health*` |

Middleware on `background`: lighter than `api` (request context + maintenance; no tenant/key tags on most paths).

### 3.4 `shared/` (shared layer index)

Adapters used by both services. **Features import shared; shared does not import feature implementations** (small documented exceptions).

| Area | Folder |
| ---- | ------ |
| Persistence | `prisma/`, `database.ts`, `query/`, `pagination/` |
| HTTP cross-cutting | `middleware/`, `rate-limit/`, `validation/` |
| Security | `permissions/`, `crypto/`, `audit/`, `security/` |
| Infra clients | `cache/`, `observability/`, `storage/`, `push/` |
| Domains | `mail/`, `cloud-storage/`, `vendor/`, `contact/`, `document/`, `task/`, `bank-cc/`, `file-type/`, `logo/`, `typesense/`, `ai/`, `jobs/`, `email/` |
| Utilities | `helpers/`, `errors/`, `async/`, `date/`, `constants/`, `version/`, `cron/`, `socket/`, `placement/`, `filter/`, `saved-filters/`, `reference-data/`, `runtime-capabilities/`, `environment/`, `malware/`, `file-preview/`, `file-kind-sniffer/`, `network/`, `oauth/`, `storage-metering/`, `status/` |

---

## 4. Frontend (`frontend/`)

Nx workspace. **npm workspace root is `frontend/`** (run builds/tests from there).

```text
frontend/
├── package.json / package-lock.json
├── nx.json / tsconfig.json
├── Dockerfile                        # Web production: Node build → nginx:8080
├── nginx.conf                        # SPA + prerendered route dirs
├── STYLING.md                        # Styling conventions (tokens, themes)
├── styles/                           # Shared theme.css, base.css, chips.css, …
├── public/                           # Static assets copied to web + mobile builds
│   ├── icons/ fonts/ assets/
│   └── bank/                         # Country JSON for bank UI
├── scripts/                          # Postprocess Encore client, a11y, e2e helpers
├── e2e/                              # Playwright suites
│   ├── auth/
│   ├── web-accessibility/
│   ├── mobile-auth/
│   └── web-socket/
│
├── apps/
│   ├── web/                          # Dashboard + marketing/prerender pages
│   └── mobile/                       # Capacitor hybrid app
│
└── libs/
    ├── shared-services/              # NgRx, facades, Encore client, auth/crypto
    └── shared-ui/                    # Cross-app Angular UI widgets
```

### 4.1 `apps/web/src/app/`

| Path | Role |
| ---- | ---- |
| `app.config.ts`, `app.routes.ts` | Bootstrap, routing |
| `app.routes.server.ts` | SSG / prerender route config |
| `popup-loaders.ts` | Lazy popup component loaders |
| `dashboard-route.providers.ts` | Dashboard NgRx + effects registration |
| `pages/` | Route shells: `dashboard/`, `home/`, `pricing/`, legal, `platform/`, … |
| `features/` | Product domains (tables, pages, popups) — **primary business UI** |
| `components/` | Domain-neutral chrome — **must not import `features/`** |
| `core/` | App-wide guards, interceptors (web-specific) |
| `platform/` | Platform-admin entry (shared with libs) |
| `services/` | Web-only services |
| `styles/` | `*.classes.ts` Tailwind string barrels (split detail, filters, tables) |
| `directives/`, `utils/` | Small web-only helpers |

### 4.2 `apps/web/src/app/features/` (product domains)

| Feature | Typical contents |
| ------- | ---------------- |
| `auth/` | Login, register, QR, onboarding hooks |
| `tasks/` | Task page, table, popup, tabs |
| `documents/` | Files listing, upload, viewer integration |
| `contacts/`, `contact-lists/` | People, lists |
| `vendors/` | Companies |
| `profiles/` | Profile groups, cards |
| `banks/`, `credit-cards/`, `credentials/` | Sensitive field UIs |
| `mail/` | Inbox, compose, split mail page |
| `objects/`, `object-lists/` | Inventory-style entities |
| `users/` | Member admin |
| `settings/` | Board settings editors |
| `saved-filters/` | Saved filter manager page |
| `cloud-storage/`, `integrations/`, `attachments/` | Integrations & attachments |

**Convention per feature:** `*-page/`, `*-table/` or `*-page` + table folder, `*-popup/`, `*.routes.ts`, `README.md`.

### 4.3 `apps/web/src/app/components/` (shared chrome)

Reusable dashboard UI **without** domain rules:

| Folder | Role |
| ------ | ---- |
| `table/` | `table-frame`, `table-header`, `table-content`, selection bar, saved-filter chips |
| `side-compact-view/`, `side-table-panel/` | Master–detail split |
| `split-feature-header/`, `split-pane-search/` | Split list chrome |
| `popup/` | `popup-panel`, side/main panels |
| `main-top-bar/` | Section header (search, archive) |
| `input-display/` | Read/edit field display (text, textarea, pills, …) |
| `inputs/` | Dropdowns, selects, filters, date-input |
| `file-viewer/` | Preview orchestration |
| `layout/` | Sidebar, drawer-related chrome |
| `mail/` | Web-only mail chrome (body, preview) |
| `buttons/`, `bottom-action-bar/`, `toggle-switch/` | Actions |

### 4.4 `apps/mobile/src/app/`

| Path | Role |
| ---- | ---- |
| `shell/` | Dashboard shell, navigation, bottom sheets |
| `features/` | Mobile feature modules (parallel vocabulary to web, not mirrored file tree) |
| `platform/` | Native auth, crypto, Capacitor adapters |
| `plugins/` | e.g. `native-core` local Capacitor plugin |
| `shared/` | Mobile-only shared components/utils |
| `core/` | Mobile guards, startup |

**Mobile `features/` (examples):** `auth`, `tasks`, `documents`, `contacts`, `vendors`, `profiles`, `mail`, `banking`, `credentials`, `settings`, `onboarding`, `invitations`, `shortcuts`, `objects`, `cloud-storage`, `attachments`, `home`, `mass-edit`, `developer-tools`.

### 4.5 `libs/shared-services/src/`

| Path | Role |
| ---- | ---- |
| `client/` | **Generated** Encore TypeScript client |
| `auth/` | Session, Better Auth client wiring |
| `crypto/` | Client crypto helpers |
| `membership/` | Board/membership |
| `integrations/` | OAuth popup helpers |
| `core/store/` | **NgRx** feature stores, facades, effects, dashboard providers |
| `core/guards/`, `core/services/` | Session readiness, app services |
| `platform-admin/` | Operator console support |
| `payment-plans/` | Public pricing API consumer |

**`core/store/` feature slices (examples):** `task`, `document`, `vendor`, `contact`, `contact-list`, `profile`, `topic`, `bank`, `credit-card`, `credential`, `mail-inbox`, `mail-inbox-browse`, `mail-attachment-browse`, `cloud-storage`, `saved-filter`, `user`, `role`, `status`, `file-type`, `industry`, `account-settings`, `browse-table/`, `utils/`.

### 4.6 `libs/shared-ui/src/`

Cross-app widgets when **both** web and mobile use the same implementation: `tasks/`, `mail/`, `auth/`, `layout/`, `navigation/`, `contact/`, `vendor/`, `saved-filters/`, `selection/`, `platform-admin/`, `lists/`, `date/`, `status/`, `security/`, `maintenance/`, `directives/`, etc.

### 4.7 Path aliases (TypeScript)

| Alias | Target |
| ----- | ------ |
| `@shared-services` | `libs/shared-services/src/index.ts` |
| `@shared-services/*` | `libs/shared-services/src/*` |
| `@shared-ui` | `libs/shared-ui/src/index.ts` |
| `@shared-ui/*` | `libs/shared-ui/src/*` |
| `@web-app/*` | `apps/web/src/app/*` |

---

## 5. Dependency rules (enforced by architecture)

```text
apps/web/features  →  apps/web/components  →  @shared-ui  →  @shared-services  →  Encore API
apps/mobile/features  →  @shared-ui  →  @shared-services

backend/services/api/features  →  backend/services/api  →  backend/shared

Web ↛ Mobile    Mobile ↛ Web
shared-services ↛ shared-ui
backend/shared ↛ backend/services (except documented gate)
```

**Data flow in the client:**

```text
component → facade → NgRx store → effect → feature HTTP service → Encore client → api
```

---

## 6. Documentation (`docs/`)

| Path | Content |
| ---- | ------- |
| `docs/architecture/` | Auth, encryption, **this structure doc** |
| `docs/architecture/auth/` | Auth flows, contracts, verification |
| `docs/refactoring/` | Large refactor notes |
| `docs/audits/` | Audit artifacts |
| `docs/frontend/` | Frontend-specific docs |

**Module READMEs:** Most meaningful folders under `backend/services/**` and `frontend/apps/**` / `libs/**` carry a local `README.md` with `Last verified: YYYY-MM-DD.`

**Engineering policy:** `.cursor/rules/**` (also summarized in root `AGENTS.md`).

---

## 7. Scripts and CI

### 7.1 Root `scripts/`

| Area | Examples |
| ---- | -------- |
| `scripts/dev/` | `run-web.sh`, `run-backend.sh`, `run-mobile-browser.sh`, `stop-dev.sh` |
| `scripts/preflight/` | Pre-commit / CI gates, secret scan |
| `scripts/checks/` | Validation helpers |
| `scripts/migrations/` | Repo-wide migration utilities |

### 7.2 `.github/workflows/` (representative)

| Workflow | Purpose |
| -------- | ------- |
| `preflight-gate.yml` | PR hygiene |
| `build-frontend.reusable.yml` / `deploy-frontend.reusable.yml` | Web Docker image |
| `build-backend.reusable.yml` / `deploy-backend.reusable.yml` | Encore / Cloud Run |
| `build-mobile-ios.reusable.yml` / `deploy-mobile-*` | Mobile pipelines |
| `migrate-backend.reusable.yml` | DB migrations |
| `database-cutover.yml` | Controlled cutovers |
| `encore-client-sync-development.yml` | Client codegen on development branch |
| `release.yml` / `promotion-gate.yml` | Release train |

Branch flow (from root README): **`development` → `staging` → `main`**.

---

## 8. Local development entrypoints

From **repository root**:

```bash
nvm use
npm run install:all
npm run dev:backend    # backend/ Encore
npm run web            # frontend/ web
npm run mobile-browser # frontend/ mobile in browser
npm run gen:client     # backend gen → frontend client
npm run stop           # stop dev stack for this checkout
```

From **`frontend/`:** `npm run build:web`, `npm run typecheck`, `npm run test:web`, `npm run test:auth`.

From **`backend/`:** `npm run encore`, `npm run db:prepare`, `npm run test`, `npm run gen`.

**Web Docker build (production):** repo root `docker build -f frontend/Dockerfile .` — multi-stage Node 24 build, nginx serves `dist/apps/web` on port **8080**, preserves SSG directories and `index.csr.html` fallback.

---

## 9. What not to edit by hand

| Artifact | Source of truth |
| -------- | --------------- |
| `frontend/libs/shared-services/src/client/client.ts` | `npm run gen` (backend) |
| `backend/encore.gen/` | Encore codegen |
| `backend/shared/prisma/generated/` | `prisma generate` |
| Lockfiles | `npm ci` only in `frontend/` and `backend/` |

---

## 10. Quick domain map (product ↔ code)

| Product area | Web feature folder | Mobile feature | Backend feature / module |
| ------------ | ------------------ | -------------- | ------------------------ |
| Tasks | `features/tasks/` | `features/tasks/` | `api/features/task/` |
| Files | `features/documents/` | `features/documents/` | `api/features/document/`, `upload` |
| Companies | `features/vendors/` | `features/vendors/` | `api/features/vendor/` |
| People | `features/contacts/` | `features/contacts/` | `api/features/contact/` |
| Mail | `features/mail/` | `features/mail/` | `api/features/mail/`, `background/mail-worker/` |
| Profiles | `features/profiles/` | `features/profiles/` | `api/features/profile/` |
| Auth | `features/auth/` | `features/auth/` | `api/auth/`, `api/encryption/` |
| Settings | `features/settings/` | `features/settings/` | `api/settings/`, `platform/` |
| Drive | `features/cloud-storage/` | `features/cloud-storage/` | `api/cloud-storage/`, `background/cloud-storage-sync/` |

This table is indicative; some surfaces span multiple modules (e.g. `socket/`, `shared/mail/`).