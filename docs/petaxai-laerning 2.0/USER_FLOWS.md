# User flows

Summary grounded in `app-routing.module.ts` and the feature pages. Non-technical journeys and which API each screen calls are owned by [`docs/workflow/`](docs/workflow/) (`USER_WORKFLOW.md`, `UI_WORKFLOW.md`) — link there for depth.

## Authentication

1. **Sign in** (`/login`) — Supabase Google OAuth (PKCE) or email/password. Returns to `/auth/callback`, which completes the session.
2. **Sign up** (`/signup`), **forgot password** (`/forgetpassword` → OTP confirm).
3. **Org picker** (`/org-picker`, guarded) — when a user belongs to more than one organization (or must select one), they pick before entering the dashboard. The active org drives branding and scoping.

After auth, `authGuard` protects the `DashboardComponent` shell; the landing child is `/dashboard`.

## By role

The dashboard adapts to the signed-in role (organization/admin, teacher, student). Role and org come from IAM.

### Organization / admin
- **Directory** (`/directory`, teachers/students tabs) — view roster, open a teacher/student to manage.
- **Approvals** (`/approval`, `/approval-pending`) — approve pending teachers and students; approved students are notified by email.
- **Assign teachers** to students (`/assign-teacher`), **invite** (`/invite-teacher`, `/invite-student`).
- **Branding / customise** (`/settings/customize`) — app name, logo, favicon, theme colours, applied live.
- **Settings / account** (`/settings`, `/settings/:tab`).

### Teacher
- **Courses** (`/courses`) — courses they created plus org courses.
- **Upload course** (`/course-upload`) — cover image, chapters, video/document files (validated types/size), save or update.
- **Course detail** (`/course-details`) — chapters, files, progress, ratings; discussions.
- **Assessments** (`/assessment`, questionnaire) — author questions, review student answers, publish feedback.

### Student
- **Courses / library** (`/courses`, `/library`) — assigned teacher courses + public org courses; favorite, open.
- **Course detail** — watch/read, mark progress (per file/chapter), rate.
- **Assessment** — submit answers, retry (version bumps), view teacher feedback.
- **AI mode** (`/ai-mode`) — ask questions; streamed answer with citations and conversation history; delete conversations.

## Cross-cutting

- **Pricing** (`/pricing`), **how it works** (`/how-it-works`), **website** (`/website`) — public/marketing surfaces.
- Unknown routes redirect to `/login`.
- A service-health banner (root `app.component`) warns when IAM or Logic is unreachable, with a retry.
