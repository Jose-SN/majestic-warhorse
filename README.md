# Majestic Warhorse

Angular single-page app for a learning / course platform with **admin (organization), teacher, and student** roles. Organizations white-label the app (branding, logo, colours); teachers upload courses and assessments; students take courses, submit answers, and use an AI study mode.

This repo is the **web frontend only**. It talks to two external backends and Supabase; it owns no database (see [ARCHITECTURE.md](ARCHITECTURE.md) and [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)).

## Quick start

```bash
npm install
npm start                 # ng serve → http://localhost:4200
```

Configure API/auth endpoints in `src/environments/environment.ts` (see [.env.example](.env.example)). Node 20–24 and npm 10.9.2 are required.

## Commands

```bash
npm start                 # dev server
npm run build             # dev build → dist/majestic-warhorse
npm run build:cloudflare  # production build (environment.prod.ts)
npm run deploy:cloudflare # prod build + wrangler deploy (Cloudflare Workers)
npm run preview:static    # serve the built dist/ locally
npm test                  # ng test (Karma + Jasmine, Chrome)
npm run lint              # ng lint
npm run prettier          # format src/**
```

## How it connects

```
Angular SPA ──┬─ Supabase ................ Google OAuth (PKCE) sign-in
              ├─ IAM API (iamApi) ......... identity, orgs, applications
              └─ Logic API (majesticWarhorseApi) .. courses, roster, library, AI chat proxy
```

The browser talks only to IAM and Logic. The Logic backend is what calls the Shared AI service — the frontend never does. HTTP headers (`Authorization: Bearer`, `x-app-id`) are injected globally by `HeaderInterceptors`.

## Project files

| File | Purpose |
| ---- | ------- |
| [PRD.md](PRD.md) | Product requirements (summary → `docs/product_requirements/`) |
| [DESIGN.md](DESIGN.md) | UI/UX guidelines (→ `STYLING.md`, `docs/design_v1/`) |
| [TECH_STACK.md](TECH_STACK.md) | Technologies used |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System architecture |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Client data models + store (DB is backend-owned) |
| [API_DOCUMENTATION.md](API_DOCUMENTATION.md) | API surface (→ `docs/API_DOCUMENTATION.md`) |
| [USER_FLOWS.md](USER_FLOWS.md) | User journeys by role |
| [TASKS.md](TASKS.md) | Development roadmap |
| [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) | Definition of done |
| [.env.example](.env.example) | Required configuration values |

## Docs and rules

`docs/` is a curated knowledge base — start at [`docs/DOCUMENTATION-INDEX.md`](docs/DOCUMENTATION-INDEX.md). Engineering conventions live in [`CLAUDE.md`](CLAUDE.md) and [`.cursor/rules/`](.cursor/rules/). `docs/project-x-reference/` is read-only reference material (anonymized as Project X).

## Deploy

Production is a static build served from Cloudflare Workers with SPA fallback (`wrangler.jsonc`). `npm run deploy:cloudflare` builds with `environment.prod.ts` and runs `wrangler deploy`. The Angular service worker is intentionally disabled.
