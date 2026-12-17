# User flows

Last verified: 2026-12-17.

Summary grounded in `app-routing.module.ts` and the feature pages. **Identity model** (org vs independent teacher, multi-role users, course access): [`space-architecture.md`](./space-architecture.md) § Identity and affiliation model.

Non-technical journeys and which API each screen calls are owned by [`docs/workflow/`](../workflow/) (`USER_WORKFLOW.md`, `UI_WORKFLOW.md`) — link there for depth.

## Authentication

1. **Sign in** (`/login`) — Supabase Google OAuth (PKCE) or email/password. Returns to `/auth/callback`, which completes the session.
2. **Sign up** (`/signup`), **forgot password** (`/forgetpassword` → OTP confirm).
3. **Org picker** (`/org-picker`, guarded) — when a user belongs to more than one organization (or must select one), they pick before entering the dashboard. The active org drives branding and scoping.
4. **Personal / creator context** (target) — user may use the app without an active org to browse the global catalog or manage an independent teacher space.

After auth, `authGuard` protects the `DashboardComponent` shell; the landing child is `/dashboard`.

## Affiliation journeys (requirements)

### Create or join an organization

```mermaid
flowchart LR
  Signup[Sign up IAM user] --> OrgCreate[Create organization account IAM]
  OrgCreate --> Space[Provision organization learning space Logic]
  Space --> Admin[First user becomes org admin roster]
  Admin --> Brand[Branding settings]
  Admin --> Invite[Invite teachers and students]
```

### Become an org teacher (approval required)

1. User selects organization context (org picker).
2. User **requests** teacher access (register on roster / invite acceptance) → `user_roles` with `teacher`, status **pending**.
3. **Org admin** opens **Approvals** (`/approval`, `/approval-pending`) and approves or rejects.
4. On approve → status **approved**; user may **create org courses** (public or private) if capabilities allow.
5. If rejected → user remains a non-teacher in that org (may still be student or independent teacher elsewhere).

### Become an independent teacher (no org approval)

1. User works in **creator** context (no `iam_organization_id`).
2. User creates or claims a **creator learning space** (target API: `POST /api/v1/spaces/creator`).
3. User uploads **public or private** courses to the global catalog.
4. Other users discover courses via catalog; access follows public/private and free/paid rules.

### Student paths

| Path | Steps | Access |
|------|--------|--------|
| **Casual learner** | Sign in → browse catalog (no roster) | All **public** courses (any org or indie); **private** only after **payment** where required |
| **Org student** | Register on org roster → optional admin approval | Org rules + assigned teachers + public catalog |
| **Teacher’s student** | Request link to a teacher → **teacher approves** (`teacher_students`) | Teacher’s courses per assignment + public catalog |
| **Student becomes teacher** | Choose org teacher request **or** independent creator path | Keeps learner enrollments; adds teaching capabilities |

### Course access (decision)

```mermaid
flowchart TD
  Open[User opens course detail] --> A{course.access public?}
  A -->|yes| P{price_model free?}
  P -->|yes| OK[Access]
  P -->|no| Pay[Pay or enroll]
  Pay --> OK
  A -->|no| G{Has grant?}
  G -->|paid enrollment| OK
  G -->|org roster assignment| OK
  G -->|teacher_students approved| OK
  G -->|no| Deny[403 or paywall]
```

## By role (UI surfaces today)

The dashboard adapts to signed-in **context** (active org + effective roles). A user may switch org or act as independent teacher when those contexts exist. Role hints come from IAM session and Logic `user_roles`; see multi-role note below.

### Organization / admin

- **Directory** (`/directory`, teachers/students tabs) — view roster, open a teacher/student to manage.
- **Approvals** (`/approval`, `/approval-pending`) — approve pending **teachers** and **students**.
- **Assign teachers** to students (`/assign-teacher`), **invite** (`/invite-teacher`, `/invite-student`).
- **Settings → Roles and access** (`/settings/permissions`) — role capability matrix (read-only today; org overrides planned).
- **Branding / customise** (`/settings/customize`) — app name, logo, favicon, theme colours, applied live.
- **Settings / account** (`/settings`, `/settings/:tab`).

### Teacher (org-approved or independent)

- **Courses** (`/courses`) — courses they created plus org courses (org teachers).
- **Upload course** (`/course-upload`) — set **public or private**, pricing where supported, chapters, media.
- **Course detail** (`/course-details`) — chapters, files, progress, ratings; discussions.
- **Assessments** (`/assessment`, questionnaire) — author questions, review student answers, publish feedback.
- **Approve student requests** (target UX on directory/assign flows) — formal `teacher_students` link.

### Student (may also hold teacher role)

- **Courses / library** (`/courses`, `/library`) — assigned teacher courses, public catalog, paid enrollments.
- **Course detail** — watch/read, mark progress, rate; paywall when private + paid.
- **Assessment** — submit answers, retry, view teacher feedback.
- **AI mode** (`/ai-mode`) — study assistant with streaming answers and citations.

### Multi-role in one session

```mermaid
flowchart LR
  U[One IAM user]
  U --> A[Org A: admin]
  U --> B[Org A: teacher and student]
  U --> C[Creator: indie teacher]
  U --> D[Catalog: casual learner]
```

UI should make **active context** obvious (org name, “teaching as” vs “learning as”) so actions route to the correct space and permissions.

## Cross-cutting

- **Pricing** (`/pricing`), **how it works** (`/how-it-works`), **website** (`/website`) — public/marketing surfaces.
- Unknown routes redirect to `/login`.
- A service-health banner (root `app.component`) warns when IAM or Logic is unreachable, with a retry.