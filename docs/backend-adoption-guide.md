# Backend adoption guide (AdminPlease patterns)

Last verified: 2026-12-01.

**Self-contained reference.** Everything needed to adopt AdminPlease backend patterns is in **this file**, plus optional **`frontend-adoption-guide.md`** in the same folder for the Angular client. You do not need other repo READMEs or Cursor rules to apply this guide. Version numbers match `backend/package.json` when this document was last verified.

---

## 1. Technology stack

| Layer | Choice | Version / notes |
| ----- | ------ | ---------------- |
| Runtime | Node.js | ≥ 24.18.0 |
| Framework | Encore.ts | `encore.dev` ^1.58.9 |
| Language | TypeScript | ~6.0.2 (`@typescript/typescript6` pin) |
| HTTP APIs | Encore `api()` | Explicit Request/Response types |
| Request validation | `encore.dev/validate` | Canonical for API bodies (MinLen, MaxLen, …) |
| Adapter validation | `zod` | ^4.3.6 — webhooks / third-party payloads |
| Database | PostgreSQL + Prisma | Prisma ^7.7.0, `@prisma/client`, `@prisma/adapter-pg`, `pg` |
| Cache / coordination | Redis | `ioredis` ^5.6.1 — sessions, rate limits, leases |
| Auth | Better Auth | ^1.7.14 + Encore auth gateway |
| WebAuthn | `@simplewebauthn/server` | ^13.3.3 |
| JWT/JWK | `jose` | ^6.2.2 |
| Unit tests | Vitest | ^5.0.5, multi-project |
| Client codegen | `npm run gen` | Encore client → `frontend/libs/shared-services/src/client/client.ts` |
| Infra (production) | GCP | Cloud Run, Cloud Scheduler, Pub/Sub; OpenTofu under `backend/infra-config/` |

**Active Encore processes (only two service roots):**

| File | Service name | Role |
| ---- | ------------ | ---- |
| `backend/services/api/encore.service.ts` | `api` | Board HTTP, Better Auth mount, sockets, domain features |
| `backend/services/background/encore.service.ts` | `background` | Mail worker, transactional email, AV/thumbnails, crons |

**Never** add nested `encore.service.ts` under `services/api/` — Encore errors if a service is nested inside another.

---

## 2. Directory layout

```text
backend/
  services/
    api/                    # One Encore service; many module folders
      accounts/ auth/ encryption/ features/ platform/ users/ socket/ …
      encore.service.ts     # ONLY service root for HTTP product
      resource-limits.ts    # Side-effect import: all *.rate-limit.ts + metrics
    background/             # Second Encore service
      email/ mail-worker/ cloud-storage-sync/ document-expiry/ …
      encore.service.ts
  shared/                   # Adapters used by api + background (no feature imports)
    prisma/schema/          # Multi-file Prisma schema
    prisma/migrations/      # Forward-only SQL migrations
    middleware/ database.ts cache/redis/ observability/ …
  scripts/                  # db:prepare, integration runners
  vitest.config.ts          # FEATURE_GATES + unit project
  package.json
```

**Dependency direction:**

```text
services/api/features/*  →  services/api/*  →  shared/*
services/background/*    →  shared/*
shared/*                 ↛  services/*   (one documented exception: maintenance gate)
```

---

## 3. Terminology (auth and tenancy)

| Term in APIs/docs | Meaning |
| ----------------- | ------- |
| `Account` / `accountId` | **Board / workspace** (tenant) |
| `BetterAuthAccount` | Linked external IdP credential (Google, Microsoft, …) |
| Passkey | Identifies a **user** across boards |
| Separate checks | Identity login, installation attestation, board-key access, session possession proof, board permissions |

UUID in a URL is **not** authorization — queries must scope by authorized `accountId`.

---

## 4. API service — module map

All modules live under **one** Encore service `api`. Handlers are `api()` in module folders.

| Module folder | Responsibility (summary) |
| ------------- | ------------------------ |
| `accounts/` | Subscribe, join board |
| `ai/` | Company enrichment (OpenAI/Gemini), webscraper libs |
| `auth/` | Better Auth on `/api/auth/*`, Encore Gateway (single mount) |
| `cloud-storage/` | Google Drive, OneDrive, Dropbox connect/sync HTTP |
| `encryption/` | Device keys, escrow, wraps, attestation, recovery |
| `features/*` | Domain APIs: task, vendor, contact, document, mail, profile, bank, … |
| `google-api/` | Address validation, Places (paid APIs) |
| `health/` | Public `/health`, `/health/ready` |
| `logo/` | Logo search/upload |
| `notifications/` | Notification preferences, daily brief |
| `platform/` | Global catalogs, super-admin, maintenance, mobile version gate |
| `push/` | Device tokens, APNs |
| `roles/` | Custom roles CRUD |
| `seed/` | Dev/bootstrap reference data |
| `settings/` | Board name, user locale |
| `socket/` | Authenticated realtime stream + Redis transport |
| `typesense/` | Company suggestions, internal index updates |
| `users/` | Member directory |

**Auth rules:**

- Tenant endpoints: `auth: true`.
- Super-admin: `auth: false` + `tags: ["super-admin"]` (or `super-admin-access`); use `getSuperAdminUserId()`.
- **One** Better Auth mount and **one** Gateway on `api` — do not add a second Gateway.

**Writes → clients:**

1. Controller → domain service.
2. On success → colocated `socket-*.service.ts` → `emitToAudience`.
3. Socket emit failure is logged only — **must not** fail HTTP.

---

## 5. Background service — what runs where

| Concern | `api` | `background` |
| ------- | ----- | -------------- |
| User CRUD, auth, sockets | Yes | No |
| Azure Graph `Mail.Send` secrets | No | Yes |
| ClamAV scan, thumbnails after upload | Enqueue only | Executes |
| IMAP/mail worker, cron ticks | HTTP for connect/settings | Worker + Pub/Sub |
| Product browsers calling `/email/*` | No (`expose: false`) | Internal / Encore client only |

**Cross-service calls:** generated Encore client (`~encore/clients`), e.g. `background.enqueueFileUploaded`, `background.sendTransactionalEmailNow`.

**Background middleware:** `withRequestContext` only (ALS, maintenance, error capture) — no tenant/key-possession tags on this process.

**Typical background HTTP (ops / scheduler / internal):**

| Endpoint style | Purpose |
| -------------- | ------- |
| `POST /email/send-now`, `POST /email/enqueue` | Transactional mail |
| `POST /upload/enqueue` | Post-upload processing |
| `POST …/cron` (OIDC) | document-expiry, soft-delete-purge, cloud-storage-token-refresh, mail-worker ticks |
| `GET /background/health`, `GET /background/health/ready` | Process probes |

---

## 6. Middleware on `api` (order matters conceptually)

| Middleware | Effect |
| ---------- | ------ |
| `withRequestContext` | Async local storage, maintenance gate, HTTP rate limit, `api_error` capture |
| `requireWriteAccessWithTag` | Tag `write-access` |
| `requireOwnerAccessWithTag` | Tag `owner-access` |
| `requireAdminAccessWithTag` | Tag `admin-access` |
| `requireKeyPossessionWithTag` | Tag `key-possession` (device-key proof lease for E2EE) |
| `finaliseShapeWithTag` | Tag `finalise-shape` — permission-shaped responses |
| `requireSuperAdminWithTag` | Operator plane |

Tenant and encryption gates are **orthogonal** — a request can pass auth and still fail key possession.

---

## 7. Validation policy

### Encore HTTP (canonical)

```text
HTTP request → encore.dev/validate on declared types → handler
```

- Use branded types from `encore.dev/validate`.
- Do **not** maintain parallel Zod schemas for standard Encore request bodies.

### Untrusted ingress

For webhooks, provider JSON, attestation blobs:

- Validate structure at the **adapter** (often Zod).
- Add signature verification, size limits, rate limits, timeouts.
- Map into internal types after validation.

### Frontend

Angular forms validate UX; **server remains authoritative**.

---

## 8. HTTP cross-cutting (every new `api()` datatype)

Colocate with the feature; register limits via `resource-limits.ts` import chain.

| File pattern | Purpose |
| ------------ | ------- |
| `*.rate-limit.ts` | `defineRateLimit`, reject mode, default ~100/min, **fail closed** if Redis unavailable |
| `*-encore-metrics.ts` | `createResourceOperationMetrics`, same `resource` id as limiter |
| `permissions-*.ts` | Permission catalog; shape with `permissions.shape*` |
| `shared/audit` | Security events only (auth, encryption, account); **best-effort**, not all CRUD |

**Audit:** `bestEffortAuditWriter` — failure must not break primary operation.

---

## 9. Data layer (Prisma + PostgreSQL)

**Schema location:** `backend/shared/prisma/schema/*.prisma` (multi-file).

**Access:** Singleton `shared/database.ts` — Prisma client with `$extends`; local URL:

```bash
DATABASE_URL="$(encore db conn-uri adminplease-dev)"
```

**Naming:**

- Prisma model: `PascalCase`
- Fields: `camelCase`
- PostgreSQL table: **required** `@@map("snake_case_plural")`
- Columns: `@map("snake_case")` when DB name differs

**Model field order:**

1. Primary key
2. Domain scalars (alphabetical)
3. FK scalars + `@relation` pairs grouped
4. Inverse relations
5. `createdAt`, `updatedAt` last (both `@db.Timestamp()`)
6. `@@index` / `@@unique` / `@@map`

**IDs:** New domain entities prefer **UUIDv7** where policy applies; do not casually migrate legacy PKs.

**Migrations:**

- Path: `shared/prisma/migrations/<timestamp>_<slug>/migration.sql`
- Forward-only, idempotent SQL where possible
- Renaming a table: `ALTER TABLE … RENAME TO` — never Prisma DROP/CREATE that destroys data
- `npm run migrate:deploy` for apply; local guard: `npm run db:prepare` before `encore run`

**Redis vs Postgres:**

- Redis: sessions, rate limits, distributed leases, auth role cache, **not** primary store for tasks/vendors/etc.
- Source of truth for relational data: PostgreSQL; live updates also via WebSocket to clients.

**Raw SQL:** Use `shared/query` building blocks when ORM is insufficient; parameterized only.

---

## 10. Jobs, crons, Pub/Sub

**Default pattern:**

```text
GCP Cloud Scheduler → OIDC-authenticated HTTP cron on Encore
        or
Pub/Sub topic (*.topic.ts) → subscription handler (*.subscription.ts)
```

- Handlers must be **idempotent** (at-least-once delivery).
- Use outbox/reconciliation when publish loss is unacceptable.
- Encore `encore.dev/cron` only with explicit justification.

**Pub/Sub in product:**

- Transactional email topic, file-uploaded, cloud-storage sync, vendor job batches, document expiry, etc.
- Do not publish from random callers — enqueue endpoints own validation.

---

## 11. Integrations (adapter pattern)

| Domain | Where |
| ------ | ----- |
| Mail providers | `shared/mail` registry; worker in `background/mail-worker` |
| Cloud storage OAuth | `api`; token refresh + sync in `background` |
| S3-compatible storage | `@aws-sdk/client-s3` via `shared/storage` |
| Search | `typesense` npm package via shared adapter |
| AI | `openai`, `@google/genai` behind `shared/ai` |
| Google/Microsoft APIs | `googleapis`, `google-auth-library`, `@azure/msal-node` |

**Rule:** No `if (gmail)` in domain services — only in provider adapters.

**HTML from providers:** Sanitize before client render (`cheerio` / pipeline in shared).

---

## 12. Security checklist

- Secrets: `encore.dev/config` / Encore secrets — **never** in git or logs.
- Webhooks: constant-time secret comparison; validate at startup.
- Production fail-closed: `getAppEnvironment().isProductionLike`.
- Rate limit mutating and expensive endpoints.
- Typed errors at boundaries (`*.errors.ts`), not raw `Error` strings.
- Multi-tenant: every query filters by authorized board/account.
- E2EE endpoints: key-possession middleware + encryption services — separate from login session.

---

## 13. Observability

- `shared/observability` loggers; structured fields.
- `npm run validate:observability` — repo script for consistency.
- Metrics paired with rate limits per resource.
- Health endpoints must not throw; readiness returns structured status.

---

## 14. Testing

### Vitest projects

| Project | Scope |
| ------- | ----- |
| `unit` | All `**/*.test.ts` under `backend/` **except** paths owned by `FEATURE_GATES` |
| Named gates below | **100%** statement/branch/function/line on configured runtime files |

### FEATURE_GATES (enforced coverage)

`profile`, `status`, `saved-filter`, `file-kind`, `file-type`, `industry`, `topic`, `bank`, `bank-cc`, `credit-card`, `credential`, `credential-shared`, `document`, `task`, `vendor`, `contact`, `mail`, `email`, `document-expiry`, `soft-delete-purge`, `storage-metering`, `cloud-storage-shared`, `cloud-storage`, `cloud-storage-token-refresh`, `cloud-storage-sync`, `background-jobs`

**Optional / opt-in DB projects:** `contact-pg`, `profile-pg`, `vendor-pg`, `mail-pg`, `upload-pg`, `mail-ingest-smoke`, `mail-process` (require live `DATABASE_URL`).

### Commands (from `backend/`)

```bash
npm test                              # All projects
npx vitest run --project unit         # Broad unit slice only
npm run test:features                 # All gated features
npm run test:coverage:features        # Gated + coverage
npm run test:profile                  # Single gate example
npm run test:integration:auth:browser
npm run typecheck
npm run lint
```

**Unit test rule:** Do not import unmocked `shared/database.ts` in unit tests (pulls real SQL).

**Promoting a feature to a gate:**

1. Reach 100% on runtime files in scope.
2. Add entry to `FEATURE_GATES` in `vitest.config.ts`.
3. Add `test:<name>` and `test:coverage:<name>` to `package.json`; extend `test:features`.
4. Document tests in feature README.

---

## 15. API client generation

```bash
cd backend
npm run gen
```

Steps (encoded in `package.json`):

1. `encore gen wrappers`
2. `encore gen client … --output=../frontend/libs/shared-services/src/client/client.ts`
3. `node ../frontend/scripts/postprocess-encore-client.mjs`

Edit **source** handlers and types only — not `encore.gen/`, not generated Prisma client, not `client.ts`.

**postinstall:** `npx prisma generate --schema=shared/prisma/schema`

---

## 16. File and naming conventions

Under `services/` and `shared/`:

| Suffix | Role |
| ------ | ---- |
| `*.controller.ts` | `api()` handlers |
| `*.service.ts` | Domain logic |
| `*.errors.ts` | Typed errors |
| `*.rate-limit.ts` | Rate limits |
| `*-encore-metrics.ts` | Metrics |
| `permissions-*.ts` | Permission catalog |
| `*.topic.ts` / `*.subscription.ts` | Pub/Sub |
| `socket-*.service.ts` | Realtime emit |

Paths: **kebab-case**. No generic `utils.ts` — use named modules (`shared/helpers/number.util.ts`, etc.).

Functions/variables: `camelCase`; classes/types: `PascalCase`; true constants: `SCREAMING_SNAKE`.

---

## 17. Feature folder template

```text
services/api/features/<feature>/
  <feature>.controller.ts
  <feature>.service.ts
  <feature>.errors.ts
  <feature>.rate-limit.ts
  <feature>-encore-metrics.ts
  permissions-<feature>.ts      # if applicable
  socket-<feature>.service.ts   # if applicable
  tests/
  README.md
```

Controllers: thin — validate (Encore), authorize (middleware + service), delegate, emit socket.

---

## 18. Complete `dependencies` (backend/package.json)

| Package | Version |
| ------- | ------- |
| `@aws-sdk/client-s3` | ^3.816.0 |
| `@aws-sdk/s3-request-presigner` | ^3.914.0 |
| `@azure/msal-node` | ^5.3.1 |
| `@better-auth/core` | ^1.7.14 |
| `@better-auth/passkey` | ^1.7.14 |
| `@better-auth/utils` | 0.4.2 |
| `@better-fetch/fetch` | ^1.3.3 |
| `@google/genai` | ^2.24.0 |
| `@kenjiuno/msgreader` | ^1.25.0-beta1 |
| `@prisma/adapter-pg` | ^7.7.0 |
| `@prisma/client` | ^7.7.0 |
| `@simplewebauthn/server` | ^13.3.3 |
| `@types/ioredis` | ^4.28.10 |
| `@types/pg` | ^8.15.1 |
| `better-auth` | ^1.7.14 |
| `better-call` | ^1.4.4 |
| `cheerio` | ^1.2.0 |
| `country-codes-list` | ^2.0.0 |
| `csv-parse` | ^7.0.2 |
| `dayjs` | ^1.11.20 |
| `encore.dev` | ^1.58.9 |
| `file-type` | ^22.0.0 |
| `google-auth-library` | ^10.9.1 |
| `googleapis` | ^171.0.0 |
| `imapflow` | ^1.3.3 |
| `ioredis` | ^5.6.1 |
| `ipaddr.js` | 2.5.0 |
| `jose` | ^6.2.2 |
| `libphonenumber-js` | ^1.13.8 |
| `libsodium-wrappers` | ^0.8.3 |
| `natural` | ^8.1.1 |
| `node-app-attest` | ^1.0.1 |
| `nodemailer` | ^9.1.1 |
| `openai` | ^6.22.0 |
| `opentype.js` | ^2.0.0 |
| `pg` | ^8.16.0 |
| `robots-parser` | 3.0.1 |
| `sharp` | ^0.35.4 |
| `tldts` | ^7.4.5 |
| `typesense` | ^3.0.6 |
| `undici` | 7.30.1 |
| `yauzl` | ^3.4.0 |
| `zod` | ^4.3.6 |

---

## 19. Complete `devDependencies` (backend/package.json)

| Package | Version |
| ------- | ------- |
| `@eslint/js` | ^9.39.5 |
| `@faker-js/faker` | ^10.0.0 |
| `@types/imapflow` | ^1.0.23 |
| `@types/node` | ^24.13.3 |
| `@types/nodemailer` | ^8.0.0 |
| `@types/yauzl` | ^3.4.0 |
| `@typescript/native` | npm:typescript@~7.0.2 |
| `@vitest/coverage-v8` | ^5.0.5 |
| `eslint` | ^9.39.5 |
| `eslint-plugin-unused-imports` | ^4.4.1 |
| `globals` | ^17.9.0 |
| `prisma` | ^7.7.0 |
| `tsx` | ^4.19.4 |
| `typescript` | npm:@typescript/typescript6@~6.0.2 |
| `typescript-eslint` | ^8.66.0 |
| `vite` | ^7.3.6 |
| `vitest` | ^5.0.5 |

---

## 20. Encore primitives (prefer over DIY)

| Need | Use |
| ---- | --- |
| HTTP | `api()` + typed Request/Response |
| Auth | `encore.dev/auth` + single Gateway |
| Secrets | `encore.dev/config` |
| Buckets | `encore.dev/storage/objects` (+ S3 adapter in shared) |
| Events | `encore.dev/pubsub` |
| Service RPC | Generated Encore clients |
| Database | Encore Postgres + Prisma |

---

## 21. Shared layer highlights (`backend/shared`)

Import from the owning folder; features must not duplicate adapters.

| Area | Role |
| ---- | ---- |
| `database.ts` | Prisma singleton, pools, `beforeExit` |
| `middleware/` | Request context, tenant tags, key possession, response finalise |
| `cache/redis/` | Redis client |
| `rate-limit/` | HTTP reject + provider wait limiters |
| `observability/` | Logging, metrics helpers |
| `audit/` | Best-effort audit writer |
| `permissions/` | Denylist evaluation, response shaping |
| `pagination/` | Cursor tokens, bounded pages |
| `query/` | Raw SQL list helpers |
| `crypto/` | P-256, HKDF-AES-GCM, base64url |
| `mail/` | Provider registry, ingest helpers |
| `cloud-storage/` | Drive connection helpers |
| `jobs/` | Job durability primitives |
| `health/` | `SELECT 1` + Redis `PING` readiness |

**Failure modes:** Redis/DB/OIDC generally fail closed (503/401/typed errors). Audit and push are best-effort.

---

## 22. Local development commands

```bash
npm ci --prefix backend
npm run db:prepare --prefix backend    # Before encore if DB needs migrate
npm run encore --prefix backend        # API on :4000 (launcher may regen Prisma)
npm run migrate:deploy --prefix backend
npm run gen --prefix backend           # After API contract change
```

From `backend/`:

```bash
npm run typecheck
npm run lint
npm test
npm run test:features
```

**Local DB reset (destructive):** `npm run migrate:reset` — wipes active Encore namespace data and reapplies migrations.

---

## 23. Greenfield scaling

| Full AdminPlease | Start smaller |
| ---------------- | ------------- |
| `api` + `background` | Single Encore service until mail/AV/cron need isolation |
| Full middleware tags | Session auth + write-access gate |
| 25+ FEATURE_GATES | One gate on core domain; `unit` elsewhere |
| E2EE + escrow | Session-only auth first |
| Typesense + multi-mail | Postgres search + one mail provider |
| Cloud Scheduler crons | Simple cron or Encore cron until scale |

---

## 24. Phase plan

**Phase 1:** Encore + Prisma + `api()` + validate + Better Auth gateway + Vitest.

**Phase 2:** Redis rate limits, metrics, permissions shaping, socket emits, `npm run gen` to frontend.

**Phase 3:** `background` service, Pub/Sub, upload/mail pipelines, Scheduler crons.

**Phase 4:** Provider registries, object storage, search index, integration tests, observability validation in CI.

---

## 25. `shared` package roles (quick index)

`async`, `audit`, `bank-cc`, `cache`, `constants`, `contact`, `cron`, `crypto`, `date`, `document`, `email`, `errors`, `file-type`, `filter`, `health`, `helpers`, `jobs`, `logo`, `mail`, `observability`, `pagination`, `permissions`, `push`, `query`, `rate-limit`, `runtime-capabilities`, `saved-filters`, `storage`, `storage-metering`, `task`, `typesense`, `validation`, `vendor`, `version` — each houses adapters documented at module level; **dependency rule:** features → shared only.