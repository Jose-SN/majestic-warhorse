# API documentation

Entry point. The authoritative HTTP catalog, payloads, and the frontend usage map live in [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md); the normative AI chat contract is [`docs/ai-architecture/AI-MVP-SHARED-CONTRACT.md`](docs/ai-architecture/AI-MVP-SHARED-CONTRACT.md). This file is the **client-side inventory**: which Angular service calls which backend path. It does not restate request/response bodies.

## Bases and headers

| Base (`src/environments/`) | Backend | Used for |
| -------------------------- | ------- | -------- |
| `iamApi` | IAM | identity, users, organizations, applications, password flows |
| `majesticWarhorseApi` | Logic | courses, roster, assessments, favorites, discussions, library files, AI chat proxy |

Every request gets `Authorization: Bearer <token>` (from the session slice) and `x-app-id` (from `AppContextService`) injected by `HeaderInterceptors` — do not add them per request. **The browser talks only to IAM and Logic.** It never calls the Shared AI service or ingest endpoints directly; Logic proxies those.

## Client services (`src/app/services/api-service/`)

Each is reached through its NgRx facade, not injected into components directly (see [ARCHITECTURE.md](ARCHITECTURE.md)).

### Logic (`majesticWarhorseApi`)

| Service | Endpoints (paths relative to the Logic base) |
| ------- | -------------------------------------------- |
| `courses-api.service` | `course/get`, `course/student/:id`, `course/save`, `course/update`, `course/delete/:id`, `status/save`, `status/update`, `status/get` |
| `students-api.service` | `students/get`, `students/save`, `students/approve/:id`, `students/approve` |
| `teachers-api.service` | `teachers/get`, `teachers/save`, `teachers/approve/:id`, `teachers/approve` |
| `branding-api.service` | `branding/get`, `branding/save`, `branding` (DELETE) |
| `questionnaire-api.service` | `question/get|save|update/:id|delete/:id`, `answer/save|get|history|update`, `answers/:id/feedback`, `answers/:id/feedback/history` |
| `favorites-api.service` | `favorites/get|save|delete/:id|delete|check` |
| `course-discussions-api.service` | `discussion/get`, `discussion/save` |
| `user-role-api.service` | `user-role/get-overview`, `user-role/permissions`, `user-role/save` |
| `chat-api.service` | `chat` (POST), `chat/stream` (SSE), `chat/conversations` (GET), `chat/conversations/:id` (GET/DELETE) |
| `mail-api.service` | `mail/send-gmail` |
| `file-download-api.service` | `file/get-blob` (returns a Blob response) |
| `health-check-api.service` | reachability `GET` against the IAM and Logic bases |

### IAM (`iamApi`)

| Service | Endpoints (relative to the IAM base) |
| ------- | ------------------------------------ |
| `auth.service` | `user/get`, `user/login`, `user/forgot-password`, `user/confirm-password`, `user/update` |
| `organization-api.service` | `organization/get|save|update|login`, `organization/forgot-password`, `organization/confirm-password`, `organization/get-for-users` |
| `registration-api.service` | user registration (`saveUserInfo`) |
| `application-api.service` | `application/get` (resolves `app_id` for the configured `client_id`) |

`auth`, `organization`, `application`, and `registration` are consumed by `IamEffects`, which is why they have no separate store slice.

## Auth (Supabase)

OAuth sign-in (Google, PKCE) runs through `@supabase/supabase-js` in `src/app/core/auth/`, outside the two REST backends. See [`docs/service_architecture/IAM-ARCHITECTURE.md`](docs/service_architecture/IAM-ARCHITECTURE.md) for how the Supabase identity maps to IAM users/orgs.
