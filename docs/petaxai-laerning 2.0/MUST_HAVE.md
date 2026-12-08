import pypandoc

content = r"""# PetaxAI Learning – Product Requirements Checklist

**Purpose:** Use this document to audit the existing PetaxAI Learning application, identify missing capabilities, and agree implementation priorities with Codex.

**Current known stack:** Angular frontend, Node.js backend, existing database, and Cloudflare R2 for file storage. Confirm the actual repository architecture before proposing changes.

**Important:** This is a product requirements checklist, not an instruction to rebuild the application. Preserve working functionality and existing architectural decisions unless there is a clear reason to change them.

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

**Priority: P0 – Core LMS**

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

**Priority: P0 – Core LMS**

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
- [x] Responsive experience for desktop, tablet and mobile.
- [x] Certificates after configured course completion requirements are met.

**Acceptance considerations**

- The dashboard shows relevant current learning activity and clear next steps.
- Progress is consistent across devices and sessions.
- Students cannot access course materials they are not authorised to view.
- Completion rules are explicit and configurable rather than inferred from video watch time alone.

---

## 4. Assessments and evaluation

**Priority: P0 – Core LMS**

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

**Priority: P1 – Important if offering instructor-led learning**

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
- Test the target participant load and supported browsers/devices.

---

## 6. Instructor and administrator management

**Priority: P0 – Core administration**

| Area | Requirements |
|---|---|
| User management | Create, edit, suspend and manage users |
| Roles | Admin, instructor, student and configurable roles |
| Course management | Create and manage courses, modules and lessons |
| Enrolment | Assign students individually or in groups |
| Instructor management | Assign instructors to courses and classes |
| Assessments | Create quizzes, assignments and examinations |
| Reporting | View student and course performance |
| Communication | Send announcements and notifications |
| Certificates | Configure certificate templates and eligibility |
| Platform settings | Manage categories, permissions and system configuration |

**Acceptance considerations**

- Role-based access is enforced on every relevant backend endpoint.
- Instructors can manage only the courses and students within their permitted scope.
- Administrative actions that affect users, courses, grades or permissions are auditable.
- Bulk operations provide validation and clear error reporting.

---

## 7. AI-powered learning features

**Priority: P2/P3 – Differentiation; introduce progressively**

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

**AI quality and safety requirements**

- Ground course-specific answers in authorised course material where possible.
- Show source references for answers based on uploaded course content.
- Respect organisation, course and user permissions during retrieval.
- Do not expose another student's data or private instructor content.
- Distinguish measured results from AI-generated estimates.
- Allow users to report incorrect or unsuitable AI responses.
- Log appropriate evaluation and usage data without collecting unnecessary personal information.
- Do not claim to infer understanding from webcam facial analysis or time-on-screen alone.

**Implementation status (2026-12-08)**

The Logic backend has a new `features/ai-learning` feature, mounted at `/ai-learning`. The Angular app has an "AI study" tab on course details and an "Explain with AI" action on wrong assessment answers. All of the quality and safety requirements above are met:

- **Grounding and sources:** answers use only the course's lesson material, numbered `[S1]`, `[S2]` …. Citations that don't match a source are dropped. Uncited answers are flagged, and the model is not called when the course has no material.
- **Permissions:** course access is decided on the server from the JWT and enrolment. Learners only see their own records. Explanations respect `feedback_mode` and attempt ownership. Instructor insights are anonymous aggregates.
- **Measured vs AI:** every response separates `measured` from `aiGenerated` (labelled "AI-generated", with a notice). Measured insights still work when AI is unavailable.
- **Reporting:** any AI response can be reported (`ai_feedback_reports`), and instructors can review reports per course.
- **Telemetry:** `ai_usage_events` records feature, outcome, citation counts and latency, with no user id, prompt or answer text.
- **No inferred understanding:** only recorded lesson completion and assessment answers are used. Nothing comes from webcam, attention or time on screen.

Known limits: source ranking is keyword-based, not vector search, and knowledge gaps are tracked per assessment, question and lesson rather than per topic. Details: `majestic-warhorse-backend/features/ai-learning/README.md`.

---

## 8. Technical, security and operational requirements

**Priority: P0 – Production foundations**

- [x] Secure authentication and password recovery.
- [x] Role-based access control.
- [x] Organisation-, course- and user-level data permissions where applicable.
- [ ] Secure video delivery and access control. *(partial — see status)*
- [ ] Private file storage and controlled downloads. *(partial — see status)*
- [ ] Database backups and recovery procedures. *(documented; restore drill pending)*
- [x] API validation and rate limiting.
- [x] Audit logs for important administrative actions.
- [x] GDPR-compliant personal data handling.
- [x] Recording consent, retention and deletion controls.
- [x] Error monitoring and application logging.
- [ ] Responsive design and accessibility. *(needs verification)*
- [ ] Performance optimisation. *(needs verification)*
- [ ] Support for expected concurrent users. *(needs a load test)*
- [ ] Reliable video streaming and reconnection. *(partial — see status)*
- [x] Secrets and provider API keys stored server-side.
- [x] Automated tests for critical permissions and workflows.

**Acceptance considerations**

- No privileged API keys are exposed in the Angular application.
- All sensitive operations validate identity, permissions and ownership on the server.
- Private media is not exposed through permanent public URLs.
- Backup and restore procedures are documented and tested.
- Errors are observable without logging passwords, tokens or unnecessary personal data.

**Implementation status (2026-12-08)**

Done:

- **Authentication:** IAM issues the JWT (password login, Google OAuth via Supabase, forgot-password flow). The Logic API now requires a valid JWT on every route through a global gate (`middleware/apiAuthGate.ts`). The only public routes are health check, API docs, org branding for the login pages, the AI ingest callback (shared secret) and the token-less sign-up profile photo (image, ≤ 5 MB). The Angular interceptor now logs the user out with a "session expired" message when the server rejects their token.
- **RBAC and data permissions:** roles come from the JWT and `user_roles`, with staff, org-admin, course-owner and enrolment checks in each feature. Raw storage operations (list, stream, replace, delete) are staff-only. GDPR export and erase now always act on the JWT user; previously a `user_id` in the request could target someone else.
- **Validation and rate limiting:** express-validator and typed errors on feature routes. Rate limits are 100 requests / 30 s per IP globally, 20 / min on AI endpoints and 10 / 15 min on privacy. JSON bodies are capped at 25 MB (previously 5 GB). `get-blob` only fetches from our own storage origins, which closes a server-side request forgery hole.
- **Audit logs, GDPR, recordings:** the audit feature records admin actions. Self-service export and erasure pseudonymise audit history. A recording needs consent, and an hourly job now deletes recordings past `retention_until` and audits each sweep.
- **Logging and monitoring:** structured JSON logs with sensitive keys redacted, no request bodies, and an `x-request-id` on every response (also included in `500` bodies). 5xx and slow requests are logged. The Angular app has a global error handler. There is deliberately no third-party error tracker.
- **Secrets:** all provider keys live in server environment variables. The Angular bundle holds only the public Supabase anon key.
- **Tests:** Vitest covers the auth gate (public list, protected routes, bad tokens, anonymous upload limits), privacy subject binding, file range parsing and server-side request forgery checks, log redaction, the retention sweep and the existing service-level access rules (160 tests). The rewritten interceptor spec covers 401 logout. Karma is still blocked by pre-existing compile errors in unrelated specs.

Partial or still to do:

- **Video and files:** recorded media streams support HTTP `Range` (seek and resume), and downloads are access-checked. However, course media is still stored in a public R2 bucket and served by permanent public URLs. Meeting "private media is not exposed through permanent public URLs" needs a private bucket plus short-lived signed URLs, which is an infrastructure change. Live-class reconnection relies on the LiveKit client and has not had a browser test pass.
- **Backups:** the procedure is documented in `majestic-warhorse-backend/docs/OPERATIONS.md` (Supabase managed backups, `pg_dump` before migrations, restore steps, a quarterly drill). The first restore drill has not been run, and R2 has no versioning yet.
- **Responsive design, accessibility, performance, concurrency:** design-system and WCAG work is ongoing per `STYLING.md`, but there has been no audit pass, Lighthouse run or load test against an agreed target number of concurrent users.

---

## 9. Recommended application pages

### Student application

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

### Instructor application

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
- [ ] Roles and permissions *(partial — see status)*
- [x] Platform settings

These are logical areas, not necessarily separate applications. Reuse components and route structures where appropriate.

**Implementation status (2026-12-08)**

The three applications share one Angular shell (`DashboardComponent`). The sidenav shows each page according to the user's role; the server enforces every permission.

| Page | Where it lives |
| ---- | -------------- |
| Home / instructor / admin dashboard | `/dashboard` (role-aware overview) |
| My courses, course management | `/courses`, `/course-overview` |
| Course details, lesson workspace | `/course-details/:id`, Course tab (player, chapters, notes, discussions, announcements) |
| Course and lesson editor | `/course-upload` |
| Live classroom | `/live-class/:id` |
| Live classes, live class management, attendance | **New** `/live-classes` |
| Assessments (student) | Assessment tab on the course page |
| Assessment builder | Quizzes and Questionnaire tabs on the course page |
| Assignments and grading | Answers tab on the course page |
| Assessment management | **New** `/assessments` (org admins and instructors) |
| AI study assistant | `/ai-mode` and the course AI tab |
| Learning insights, student insights | `/learning-history`, `/learning-calendar`, `/reports` |
| Certificates | **New** `/certificates`; course-page certificate card |
| Certificates and categories (admin) | `/settings/customize` (certificate template, category manager) |
| User and instructor management | `/people/teachers`, `/people/students` |
| Profile, settings and platform settings | `/settings`, `/settings/account`, `/settings/customize` |

New in this pass:

- **`/live-classes`** is also the link in scheduling notifications, which previously went to a missing page. Learners see their upcoming and live classes with a Join button. Org admins and instructors see every class they manage (upcoming, past or all), and can start, end or cancel a class or open its per-learner attendance (sessions, minutes, first join). Scheduling stays in the course's Live classes section.
  - Backend: new `GET /live-classes/managed`. Org admins see the whole organization; instructors see classes they created or that belong to their courses. `GET /live-classes/:id/attendance` is now managers-only; before this, any signed-in user could read it.
- **`/assessments`** lists every assessment in scope with its status, question count, graded attempts, average score and pass rate. It has search and status filters, and links to the course's Quizzes tab (edit) and Answers tab (grade) through `?tab=`.
  - Backend: new `GET /reports/assessments`. Report scope now always comes from the JWT (org admins see their organization, instructors see their own courses). The old `organization_id` / `created_by` query parameters are ignored, which closes a hole where an org admin could request another organization's report.
- **`/certificates`** lists the learner's certificates with the course name, issue date and serial, plus print or save as PDF. The print layout is shared with the course page. Certificate responses now include `course_title`, and the client accepts snake_case fields, which fixes the issue date that was always blank.

Partial:

- **Roles and permissions:** roles are assigned during approval and invitation (People). Settings → Customize shows a read-only roles catalogue. There is no screen to change an existing user's role or edit what a role may do. That changes authorization behaviour, so it needs a product decision first (who may promote whom, and whether org admins can define custom roles).

---

## 10. Suggested delivery phases

### Phase 1 – Core LMS

**Goal:** Deliver a dependable end-to-end course experience.

- [ ] Course and lesson management
- [ ] Video hosting and playback
- [ ] Student dashboard
- [ ] Enrolment and user management
- [ ] Assessments and quizzes
- [ ] Progress tracking
- [ ] Instructor and admin dashboards

### Phase 2 – Online classroom

**Goal:** Add reliable instructor-led learning.

- [ ] Live classes
- [ ] Attendance tracking
- [ ] Chat and hand raising
- [ ] Class recordings
- [ ] Polls and interactive questions
- [ ] Post-class resources

### Phase 3 – AI learning

**Goal:** Add contextual AI assistance.

- [x] AI study assistant
- [x] AI summaries and quiz generation
- [x] Course-content retrieval (RAG) — course-scoped retrieval over ingested lesson chunks (keyword ranking)
- [ ] Personal learning profile
- [x] Knowledge-gap identification
- [x] Adaptive recommendations

### Phase 4 – Learning intelligence

**Goal:** Improve retention and instructional decisions.

- [x] Teach-back assessment
- [ ] Knowledge retention tracking
- [x] Adaptive learning paths
- [ ] Live class intelligence
- [x] Automated revision planning
- [ ] Advanced instructor analytics

---

## 11. Priority summary

| Priority | Meaning | Examples |
|---|---|---|
| P0 | Essential for a usable, secure core LMS | Courses, lessons, users, assessments, progress, permissions |
| P1 | Important for the planned learning experience | Live classes, attendance, recordings, polls |
| P2 | High-value product differentiation | AI tutor, summaries, quiz generation, learning profile |
| P3 | Advanced intelligence and optimisation | Adaptive paths, teach-back, retention prediction |

Priorities should be validated against the current repository and actual product scope. Do not assume a feature is missing just because it appears in this checklist.

---

## 12. Instructions for Codex – Audit the existing repository

Use the following prompt with Codex after placing this document in the repository.

> Read `PETAXAI_LEARNING_REQUIREMENTS.md` and audit the existing PetaxAI Learning codebase against it.
>
> The known stack is Angular, Node.js, an existing database and Cloudflare R2, but inspect the repository to confirm the actual implementation.
>
> **Do not modify code yet. Do not rebuild existing functionality.**
>
> ### Audit tasks
>
> 1. Inspect the frontend, backend, database schema/migrations, authentication, storage and existing integrations.
> 2. Map existing routes, pages, components, API endpoints, models and services to the requirements in this document.
> 3. For every checklist item, classify it as:
>    - **Implemented** – working functionality exists.
>    - **Partially implemented** – some functionality exists, but important parts are missing.
>    - **Missing** – no meaningful implementation found.
>    - **Needs verification** – code exists, but functionality or security cannot be confirmed from inspection alone.
>    - **Not applicable** – outside the current product scope; explain why.
> 4. Reference concrete file paths, components, services, endpoints, models and migrations as evidence.
> 5. Identify duplicate implementations, dead code, architectural inconsistencies and incomplete workflows.
> 6. Review security, permissions, data isolation, validation, file access, video access and sensitive configuration.
> 7. Identify dependencies and blockers between requirements.
> 8. Recommend a practical implementation order based on the existing codebase, not a greenfield design.
>
> ### Required output
>
> Create `PETAXAI_LEARNING_AUDIT.md` containing:
>
> - Executive summary and overall readiness.
> - Confirmed technology stack and architecture.
> - Feature-by-feature status against this requirements document.
> - Evidence and relevant repository paths for each status.
> - Security and reliability findings, with severity.
> - Missing database models, API endpoints, UI pages and integrations.
> - Dependencies and implementation risks.
> - Prioritised implementation roadmap (P0–P3).
> - Recommended first implementation milestone with clear acceptance criteria.
> - Questions that require product-owner decisions.
>
> Be evidence-based. Do not mark a feature implemented just because a placeholder page, button or API route exists. Distinguish UI-only work from complete end-to-end functionality.
>
> Do not change application code, database schema or configuration during this audit. Only create the audit report.

---

## 13. First milestone – definition of done

Before expanding AI functionality, the core LMS should support this complete workflow:

1. Admin creates and publishes a course.
2. Instructor adds modules, lessons, videos and resources.
3. Student enrols or is enrolled.
4. Student opens a lesson, watches content and resumes later.
5. Student completes an assessment.
6. The system stores the attempt and calculates the result.
7. Student and instructor can see appropriate progress information.
8. Access permissions prevent unauthorised users from viewing private content or changing results.

A milestone is complete only when the end-to-end workflow works, is permission-checked and has appropriate tests.

---

## 14. Product direction

PetaxAI should ultimately become an AI-powered learning platform that understands each student's learning progress, identifies knowledge gaps and helps them improve continuously.

The strongest long-term differentiator is a shared student learning record connecting:

- Course and lesson activity
- Assessment results and mistakes
- Live-class participation and questions
- AI tutoring interactions
- Revision and retention history

Build this foundation with privacy, permissions and explainability in mind. It will make future personalisation more useful without requiring a redesign of the core LMS.
"""

output_path = "/mnt/data/PETAXAI_LEARNING_REQUIREMENTS.md"
pypandoc.convert_text(content, "md", format="md", outputfile=output_path, extra_args=["--standalone"])
print(output_path)
