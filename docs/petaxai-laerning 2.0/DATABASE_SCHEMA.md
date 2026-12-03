# Data model

**This repo has no database.** It is a frontend SPA. Persistent data lives in the two backends: **IAM** (identity, organizations, applications) and **Logic / majesticWarhorseApi** (courses, roster, assessments, library, chat). Backend data ownership is described in [`docs/service_architecture/`](docs/service_architecture/) (`IAM-ARCHITECTURE.md`, `LEARNING_ARCHITECTURE.md`, `AI-ARCHITECTURE.md`) — that is the source of truth for server schemas. Do not invent or mirror a SQL schema here.

This file documents the **client-side** data: the TypeScript shapes the frontend works with, the NgRx store, and browser-persisted state.

## Client models (`src/app/models/` and feature models)

| Model | Shape (summary) | Source |
| ----- | --------------- | ------ |
| `Organization`, `OrganizationCreatePayload`, `OrganizationResponse` | Org identity + contact | `models/organization.model.ts` |
| `UserOrganizationEntry` | Org a user belongs to (id, name, email, membership role) | `models/organization-picker.model.ts` |
| `RosterRow`, `PaginatedResponse<T>`, `CourseApiResponse<T>`, `UserRoleOverview` | Roster rows (teacher/student) + API envelopes | `models/roster.model.ts` |
| user status helpers | `normalizeUserStatus`, active-status checks | `models/user-status.model.ts` |
| `UserModel`, `UserLogin` | Authenticated user | `pages/login-page/model/user-model.ts` |
| `ICourseList`, `IcourseListResponse` | Course + chapter/file details, progress | `pages/courses/modal/course-list.ts` |
| `ICourseStatus` | Per-user chapter/file progress + ratings | `pages/course-details/model/course-status.ts` |
| Question / answer / feedback models | Assessment authoring and submission | `pages/questionnaire/model/` |
| Chat types | `ChatMessage`, `ChatConversation`, `ChatAskResult`, `ChatStreamEvent` | `services/api-service/chat-api.service.ts` |
| Branding | `AppBranding`, `BrandingThemeColors`, `OrganizationBrandingDto` | `core/branding/`, `services/api-service/branding-api.service.ts` |

## NgRx store (in-memory client state)

Feature slices in `src/app/store/` hold loaded lists and flags, not durable data:

- `iam` — application/appId, users, organizations, selected user/org, token.
- `courses` — `courses`, `courseStatusList` + loading/saving flags.
- `students` / `teachers` — roster rows + flags.
- `branding` — current org branding DTO.
- `questionnaire` — questions + flags; answers/feedback pass through.
- `chat` — conversations + streaming flag.
- `favorites`, `discussions`, `userRole`, `mail`, `fileDownload`, `healthCheck` — flags / small lists.
- `session` — the only **persisted** slice.

## Persisted client storage

The `session` slice is mirrored to `sessionStorage` / `localStorage` by `store/session/session.persistence.ts` (auth token, login details, auth flag, organization id/name, roles, org-picker and social-auth pending state, sidebar collapsed). Branding caches per-org snapshots under `mw-branding:*` keys. App context persists `app_id` / `application`. Treat all of these as untrusted on read and validate before use (see [`.cursor/rules/typescript.mdc`](.cursor/rules/typescript.mdc)).
