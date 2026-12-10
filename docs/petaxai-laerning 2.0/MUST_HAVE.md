# PetaxAI Learning – Product Requirements Checklist

**Purpose:** Use this document to audit the existing PetaxAI Learning application, identify missing capabilities, and agree implementation priorities.

**Current known stack:** Angular frontend, Node.js backend (Logic API), IAM for auth, existing database, and Cloudflare R2 for file storage.

**Important:** This is a product requirements checklist, not an instruction to rebuild the application. Preserve working functionality and existing architectural decisions unless there is a clear reason to change them.

**Last reviewed:** 2026-12-08 (checklist sync + design-system pass)

---

## What to do next (prioritized)

Work that is **not** done or only **partially** done. Everything else in sections 2–7 and 9 is treated as implemented unless noted.

| Priority | Item | Why it matters | Suggested action |
| -------- | ---- | -------------- | ---------------- |
| **P0** | Backup restore drill | Documented procedure is untested | Run first quarterly restore per `OPERATIONS.md`; add R2 versioning or export policy. |
| **P0** | Roles and permissions (admin UI) | Only assignment at invite/approval; no in-app role changes | Product decision: who may promote/demote; then API + Settings/People UI for role changes and optional custom roles. |
| **P1** | Responsive + accessibility **verification** (whole app) | Dashboard is responsive and token-based; other surfaces un-audited | WCAG pass on high-traffic routes; fix issues; document in `STYLING.md`. Dashboard: `dashboard-overview.component.html`. |
| **P1** | Performance + concurrency | No agreed load target or Lighthouse baseline | Lighthouse on dashboard, course player, live class; load test live classes (30–100 participants). |
| **P1** | Live class reconnection | Relies on LiveKit client; no formal test pass | Scripted reconnect test; document supported browsers. |
| **P2** | App shell: icon-rail sidebar (72px / 64px) | In Cool Slate spec but not built | Optional shell change: grouped nav pills, token widths — separate from dashboard bento. |
| **P2** | Tailwind `important` ripple check | Utilities now win over global SCSS | Spot-check AI panels, live classes, assessments, certificates for layout/colour regressions. |
| **P2** | Personal learning profile (Phase 3) | Not a single surfaced profile | Define MVP: aggregate progress + gaps + AI history; one student-facing page. |
| **P3** | Knowledge retention tracking | Phase 4 | Spaced repetition / revision outcomes tied to `learning-history`. |
| **P3** | Live class intelligence + advanced instructor analytics | Phase 4 | Question mining, session summaries, cohort trends. |

**Recently completed (moved out of “next”):**

- **Private course media** — course content (videos, documents, library files) now lives in a private R2 bucket served via short-lived, access-checked presigned URLs (`POST /file/signed-url`); `get-blob` downloads stream from the private bucket; imagery/avatars stay public. A one-time migration (`scripts/migrate-content-to-private-bucket.ts`) relocates existing content. Backend tested; see `majestic-warhorse-backend/docs/OPERATIONS.md` → Private course media.
- **Cool Slate & Cobalt design system** — canvas, card, tile, ink, accent, live colours; typography (Plus Jakarta Sans / Inter / JetBrains Mono); radii, gutters, buttons via `--ds-*` tokens. Edit surfaces in `theme.defaults.ts`, accent in `branding.defaults.ts`, scales in `_variables.scss`. Documented in `STYLING.md`.
- **Student / manager home dashboard** — bento layout, continue learning, plan, insights, recommendations, filters, goals, achievements, upcoming; responsive mobile / tablet / desktop. `src/app/components/dashboard-overview/`.
- **Logic + IAM hardening** — auth gate, RBAC fixes, rate limits, GDPR binding, audit, retention job (see §8 status).

---

## 1. Product goals

PetaxAI Learning should provide a complete learning journey:

1. Administrators and instructors create and manage learning content.
2. Students discover courses, enrol, learn and resume where they left off.
3. Students demonstrate understanding through assessments and assignments.
4. Instructors deliver live classes and support learners.
5. Students and instructors can understand progress and performance.
6. AI capabilities progressively personalise learning using reliable learning evidence.

### Product principles

- Make the next useful action clear to each user.
- Prioritise learning outcomes over vanity metrics such as watch time alone.
- Keep student, instructor and administrator experiences distinct but consistent.
- Use AI as an assistive layer; do not make unsupported claims about student understanding.
- Protect student data and enforce permissions on the backend.
- Build incrementally on the existing application.

---

## 2. Course and content management

**Priority: P0 – Core LMS** — **Done**

- [x] Create, edit, publish, unpublish and archive courses.
- [x] Organise courses into modules, sections, chapters and lessons.
- [x] Upload and manage video lessons.
- [x] Upload PDFs, documents, presentations and images.
- [x] Add external learning resources and links.
- [x] Support free and paid courses, if required by the business model.
- [x] Add course descriptions, thumbnails, learning objectives and metadata.
- [x] Configure course prerequisites.
- [x] Control student enrolment and course access.
- [x] Track lesson completion.
- [x] Save lesson and video playback position; allow students to resume.
- [x] Search, sort and filter courses.
- [x] Allow students to bookmark courses and lessons.

**Acceptance considerations**

- Only authorised users can create or modify course content.
- Published content is visible only to eligible users.
- Students can resume a lesson without losing their previous position.
- Archiving a course does not accidentally delete historical student records.

---

## 3. Student learning experience

**Priority: P0 – Core LMS** — **Done** (dashboard UX refreshed 2026-12-08)

- [x] Personalised student home dashboard.
- [x] Enrolled courses and course progress.
- [x] Video player with playback speed controls.
- [x] Resume from last watched position.
- [x] Lesson notes and bookmarks.
- [x] Downloadable learning resources, subject to access permissions.
- [x] Course announcements.
- [x] Learning calendar and upcoming classes.
- [x] Learning history.
- [x] Notifications and reminders.
- [x] Responsive experience for desktop, tablet and mobile. *(dashboard + major routes; full-app audit in “What to do next”)*
- [x] Certificates after configured course completion requirements are met.

**Acceptance considerations**

- The dashboard shows relevant current learning activity and clear next steps.
- Progress is consistent across devices and sessions.
- Students cannot access course materials they are not authorised to view.
- Completion rules are explicit and configurable rather than inferred from video watch time alone.

---

## 4. Assessments and evaluation

**Priority: P0 – Core LMS** — **Done**

- [x] Multiple-choice questions.
- [x] True/false questions.
- [x] Multiple-answer questions.
- [x] Short-answer questions.
- [x] Descriptive assignments.
- [x] Timed assessments.
- [x] Reusable question banks.
- [x] Randomised questions and answer order where appropriate.
- [x] Automatic grading for supported question types.
- [x] Manual grading for assignments and descriptive responses.
- [x] Assessment history and attempt tracking.
- [x] Instant feedback and answer explanations.
- [x] Configurable pass marks and retake limits.
- [x] Assessment and performance reports.

**Acceptance considerations**

- Assessment attempts, answers, scores and timestamps are stored reliably.
- Server-side grading is authoritative; client-side scores cannot be trusted.
- Retake rules and time limits are enforced by the backend.
- Instructors can review and grade manually assessed work.
- Students see feedback according to the assessment's release settings.

---

## 5. Live classes and communication

**Priority: P1 – Important if offering instructor-led learning** — **Done** *(reconnection/load verification in “What to do next”)*

Target classroom size: approximately **30–100 participants per class**.

- [x] Schedule live classes.
- [x] Support instructor and student roles.
- [x] Embed a virtual classroom in the application.
- [x] Support screen sharing.
- [x] Provide microphone and camera controls.
- [x] Provide student chat.
- [x] Support raise-hand functionality.
- [x] Allow instructors to control who can speak or share.
- [x] Support live polls and questions.
- [x] Track attendance and session duration.
- [x] Support class recordings, subject to consent and retention rules.
- [x] Provide class announcements.
- [x] Make post-class resources and materials available.

**Acceptance considerations**

- Students join only sessions they are authorised to attend.
- Students join with the intended default permissions (for example, viewer/muted).
- Instructor permissions are enforced server-side and by the video provider.
- Attendance handles reconnects and multiple join/leave intervals.
- Webhook processing is authenticated, idempotent and resilient to duplicate or delayed events.
- Recording consent, access, retention and deletion are handled appropriately.
- Test the target participant load and supported browsers/devices. *(scheduled under “What to do next”)*

---

## 6. Instructor and administrator management

**Priority: P0 – Core administration** — **Done** *(role editing UI in “What to do next”)*

| Area | Requirements | Status |
| --- | --- | --- |
| User management | Create, edit, suspend and manage users | Done |
| Roles | Admin, instructor, student and configurable roles | Partial — assign at invite; no edit UI |
| Course management | Create and manage courses, modules and lessons | Done |
| Enrolment | Assign students individually or in groups | Done |
| Instructor management | Assign instructors to courses and classes | Done |
| Assessments | Create quizzes, assignments and examinations | Done |
| Reporting | View student and course performance | Done |
| Communication | Send announcements and notifications | Done |
| Certificates | Configure certificate templates and eligibility | Done |
| Platform settings | Manage categories, permissions and system configuration | Done |

**Acceptance considerations**

- Role-based access is enforced on every relevant backend endpoint.
- Instructors can manage only the courses and students within their permitted scope.
- Administrative actions that affect users, courses, grades or permissions are auditable.
- Bulk operations provide validation and clear error reporting.

---

## 7. AI-powered learning features

**Priority: P2/P3 – Differentiation; introduce progressively** — **Done** *(personal learning profile in Phase 3 — “What to do next”)*

These capabilities are not required for a basic LMS launch. Build them on top of reliable course, assessment and learning-history data.

- [x] AI tutor that answers questions using authorised course materials.
- [x] AI-generated lesson summaries.
- [x] AI quiz generation from uploaded content.
- [x] AI flashcard generation.
- [x] AI explanations for incorrect answers.
- [x] Personalised learning recommendations.
- [x] Knowledge-gap identification.
- [x] Adaptive learning paths.
- [x] AI-powered revision planner.
- [x] Teach-back mode to evaluate student explanations.
- [x] Instructor insights from class questions and assessment results.

**AI quality and safety requirements** — met (see implementation status below).

**Implementation status (2026-12-08)**

The Logic backend has `features/ai-learning`, mounted at `/ai-learning`. The Angular app has an "AI study" tab on course details and "Explain with AI" on wrong assessment answers.

- **Grounding and sources:** answers use only the course's lesson material, numbered `[S1]`, `[S2]` …; uncited answers flagged; no model call without material.
- **Permissions:** server-side JWT + enrolment; learner-scoped records; instructor insights are anonymous aggregates.
- **Measured vs AI:** `measured` vs `aiGenerated` on every response.
- **Reporting:** `ai_feedback_reports`; instructor review per course.
- **Telemetry:** `ai_usage_events` without prompt/answer text.
- **No inferred understanding:** lesson completion and assessment answers only.

Known limits: keyword ranking (not vector RAG); gaps per assessment/question/lesson. Details: `majestic-warhorse-backend/features/ai-learning/README.md`.

---

## 8. Technical, security and operational requirements

**Priority: P0 – Production foundations**

- [x] Secure authentication and password recovery.
- [x] Role-based access control.
- [x] Organisation-, course- and user-level data permissions where applicable.
- [x] Secure video delivery and access control. *(private bucket + short-lived presigned URLs; see `OPERATIONS.md` → Private course media)*
- [x] Private file storage and controlled downloads. *(same; `get-blob` streams from the private bucket)*
- [ ] Database backups and recovery procedures. **→ What to do next** *(documented; restore drill pending)*
- [x] API validation and rate limiting.
- [x] Audit logs for important administrative actions.
- [x] GDPR-compliant personal data handling.
- [x] Recording consent, retention and deletion controls.
- [x] Error monitoring and application logging.
- [ ] Responsive design and accessibility. **→ What to do next** *(design tokens + dashboard responsive; audit pending)*
- [ ] Performance optimisation. **→ What to do next**
- [ ] Support for expected concurrent users. **→ What to do next**
- [ ] Reliable video streaming and reconnection. **→ What to do next** *(partial)*
- [x] Secrets and provider API keys stored server-side.
- [x] Automated tests for critical permissions and workflows.

**Implementation status (2026-12-08)**

Done: authentication (IAM JWT, global Logic gate), RBAC and GDPR subject binding, validation and rate limits, audit + recording retention job, structured logging + Angular global handler, secrets server-side, Vitest permission suite + dashboard Karma specs (see backend note on full Karma suite).

Done this pass: private/signed media (private bucket + presigned URLs). Partial — tracked in **What to do next**: backup drill, app-wide a11y/perf/load, live reconnect testing.

**Design system (frontend, 2026-12-08):** Cool Slate & Cobalt tokens; theme surfaces in `src/app/core/theme/theme.defaults.ts`; Tailwind mapping in `src/tailwind.css`; `STYLING.md`. Dashboard is the reference implementation for token-only styling.

---

## 9. Recommended application pages

### Student application — **Done**

- [x] Home dashboard
- [x] My courses
- [x] Course details
- [x] Lesson workspace
- [x] Live classroom
- [x] Assessments
- [x] AI study assistant
- [x] Learning insights
- [x] Certificates
- [x] Profile and settings

### Instructor application — **Done**

- [x] Instructor dashboard
- [x] My courses
- [x] Course and lesson editor
- [x] Live classroom
- [x] Assessment builder
- [x] Assignments and grading
- [x] Student insights
- [x] Attendance
- [x] Profile and settings

### Administrator application

- [x] Admin dashboard
- [x] Course management
- [x] User management
- [x] Instructor management
- [x] Live class management
- [x] Assessment management
- [x] Reports and analytics
- [x] Certificates and categories
- [ ] Roles and permissions **→ What to do next** *(read-only catalogue in Customize)*
- [x] Platform settings

**Route map (unchanged):** shared shell `DashboardComponent`; `/dashboard`, `/courses`, `/course-details/:id`, `/live-classes`, `/assessments`, `/certificates`, `/ai-mode`, People, Settings — see prior audit table in git history if you need the full path list.

---

## 10. Suggested delivery phases

Phases reflect **original** rollout order. Core LMS, classroom and most AI items are shipped; remaining work is in **What to do next**.

### Phase 1 – Core LMS — **Done**

- [x] Course and lesson management
- [x] Video hosting and playback
- [x] Student dashboard
- [x] Enrolment and user management
- [x] Assessments and quizzes
- [x] Progress tracking
- [x] Instructor and admin dashboards

### Phase 2 – Online classroom — **Done** *(load/reconnect verification pending)*

- [x] Live classes
- [x] Attendance tracking
- [x] Chat and hand raising
- [x] Class recordings
- [x] Polls and interactive questions
- [x] Post-class resources

### Phase 3 – AI learning — **Mostly done**

- [x] AI study assistant
- [x] AI summaries and quiz generation
- [x] Course-content retrieval (RAG) — keyword ranking over ingested chunks
- [ ] Personal learning profile **→ What to do next**
- [x] Knowledge-gap identification
- [x] Adaptive recommendations

### Phase 4 – Learning intelligence — **Partial**

- [x] Teach-back assessment
- [ ] Knowledge retention tracking **→ What to do next**
- [x] Adaptive learning paths
- [ ] Live class intelligence **→ What to do next**
- [x] Automated revision planning
- [ ] Advanced instructor analytics **→ What to do next**

---

## 11. Priority summary

| Priority | Meaning | Examples |
| --- | --- | --- |
| P0 | Essential for a usable, secure core LMS | Courses, lessons, users, assessments, progress, permissions |
| P1 | Important for the planned learning experience | Live classes, attendance, recordings, polls |
| P2 | High-value product differentiation | AI tutor, summaries, quiz generation, learning profile |
| P3 | Advanced intelligence and optimisation | Adaptive paths, teach-back, retention prediction |

**Current focus:** P0 gaps in §8 (backup drill, roles UI) and P1 verification (a11y, performance, live load).

---

## 12. Instructions for Codex – Audit the existing repository

Use the following prompt with Codex after placing this document in the repository.

> Read `docs/petaxai-laerning 2.0/MUST_HAVE.md` and audit the existing PetaxAI Learning codebase against it.
>
> **Do not modify code yet. Do not rebuild existing functionality.**
>
> Produce or update `PETAXAI_LEARNING_AUDIT.md` with evidence, security findings, and a roadmap. Mark features implemented only when end-to-end and permission-checked.

---

## 13. First milestone – definition of done

**Status: met** for the core workflow below (expand only when new gaps are found in audit).

1. Admin creates and publishes a course.
2. Instructor adds modules, lessons, videos and resources.
3. Student enrols or is enrolled.
4. Student opens a lesson, watches content and resumes later.
5. Student completes an assessment.
6. The system stores the attempt and calculates the result.
7. Student and instructor can see appropriate progress information.
8. Access permissions prevent unauthorised users from viewing private content or changing results.

Step 8 for files served from R2 is now enforced: content lives in a private bucket served via short-lived presigned URLs (see §8 and `OPERATIONS.md`).

---

## 14. Product direction

PetaxAI should ultimately become an AI-powered learning platform that understands each student's learning progress, identifies knowledge gaps and helps them improve continuously.

The strongest long-term differentiator is a shared student learning record connecting:

- Course and lesson activity
- Assessment results and mistakes
- Live-class participation and questions
- AI tutoring interactions
- Revision and retention history

Build this foundation with privacy, permissions and explainability in mind. The next concrete step toward that vision is the **personal learning profile** and **retention tracking** items in **What to do next**.