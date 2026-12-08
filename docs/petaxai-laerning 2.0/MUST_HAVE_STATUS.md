# MUST_HAVE status and next steps

Last verified: 2026-12-08. Branch: `chore/angular-18-to-21` (frontend), `main` (backend).

Status of each P0 group in [`MUST_HAVE.md`](MUST_HAVE.md) against the current code,
with the evidence that backs each call, then a short list of what to build next.
IAM-based permission enforcement is tracked separately and deferred by decision
(see the last section).

Legend: **Done** working end to end · **Partial** some of it exists, parts
missing · **Missing** no meaningful implementation · **Verify** code exists but
could not be confirmed from inspection alone.

## 2. Course and content management (P0)

| Item | Status | Evidence |
| --- | --- | --- |
| Create, edit, publish, unpublish, archive courses | Done | `course` feature; lifecycle status enum (`add_course_lifecycle_metadata.sql`), commit 0037e5c |
| Modules, sections, chapters, lessons | Done | `chapter` feature; `add_course_modules.sql` groups chapters into modules |
| Upload and manage video lessons | Done | `course-upload` page; `file` feature + Cloudflare R2 |
| Upload PDFs, documents, presentations, images | Done | `file` feature (generic file type) |
| External learning resources and links | Done | `course-upload` URL field accepts any link; `video-player` embeds YouTube/Vimeo/Loom/Drive and opens Zoom/other links in a new tab |
| Free and paid courses | Done | pricing model + enrolment; demo payment gateway (`payment` feature + checkout dialog) runs the purchase end to end. A real provider swaps into two seams; see `features/payment/README.md` |
| Descriptions, thumbnails, objectives, metadata | Done | course fields + `add_course_lifecycle_metadata.sql` |
| Course prerequisites | Done | `course_prerequisites`; enforced in `enrollment.service.ts` (`assertPrerequisitesMet`) |
| Control student enrolment and access | Done | `enrollment` feature + course access (commit 75552f9) |
| Track lesson completion | Done | `statuses` (File status at 100%) |
| Save/resume playback position | Done | `position_seconds` in `statuses`; `video-player` + `course-details` save and restore |
| Search, sort, filter courses | Done | text search (`searchFilter` pipe), sort (newest/title/progress) and lifecycle-status filter in `courses.component` |
| Bookmark courses and lessons | Done | `favorite` feature (courses); note/bookmark positions (lessons) |

## 3. Student learning experience (P0)

| Item | Status | Evidence |
| --- | --- | --- |
| Personalised student dashboard | Done | `dashboard-overview` |
| Enrolled courses and progress | Done | enrolment + `statuses`; `learning-history` aggregation |
| Video player with speed controls | Done | `video-player` (`playbackRates`) |
| Resume from last position | Done | `startPositionSeconds` in `video-player` |
| Lesson notes and bookmarks | Done | `notes` feature (positions) |
| Downloadable resources (permissioned) | Done | `file-download`; `POST /file/get-blob` now verifies the IAM JWT and checks course access (staff/creator/enrolled) when a `course_id` is sent. Inline video *streaming* still uses a direct URL — gating that is part of secure delivery (§8) |
| Course announcements | Done | `announcement` feature + course-details UI (commit 1ce75f9) |
| Learning calendar and upcoming classes | Done | `/learning-calendar` lists upcoming/live classes from the new `live-class` feature, with join authorization; sidepanel entry added |
| Learning history | Done | `learning-history` feature + `/learning-history` page |
| Notifications and reminders | Done | `notification` feature + header bell; fan-out on announcements, grading, certificates |
| Responsive desktop/tablet/mobile | Done (student pages) | courses, dashboard-overview, course-details carry breakpoints; learning-history uses auto-fit/minmax grids that reflow; checkout dialog is responsive. A full cross-device QA pass remains a verification task, not a code gap |
| Certificates on completion | Done | `certificate` feature + course-details UI |

## 4. Assessments and evaluation (P0) — complete

| Item | Status | Evidence |
| --- | --- | --- |
| Multiple-choice, true/false, multiple-answer, short-answer | Done | `assessment` engine (`single`/`multiple`/`truefalse`/`short`) |
| Descriptive assignments | Done | separate free-form `question`/`answer`/`answer_feedback` manual flow |
| Timed assessments | Done | `time_limit_seconds`; the deadline is enforced at submit (late answers score zero, past a 30s latency grace) and a live countdown auto-submits in the take UI |
| Reusable question banks | Done | `question-bank` feature + import in the assessment builder |
| Randomised questions and answer order | Done | `shuffle_questions` / `shuffle_options` |
| Automatic grading | Done | server-authoritative grading; answer key never sent to takers |
| Manual grading | Done | `answer-feedback` flow |
| Assessment history and attempt tracking | Done | `assessment_attempts` + `/learning-history` |
| Instant feedback and explanations | Done | `feedback_mode` (immediate / after submit / never) |
| Configurable pass marks and retake limits | Done | `pass_mark_percent`, `max_attempts` (backend-enforced) |
| Assessment and performance reports | Done | `GET /assessments/:id/report` + builder report row |

## 5. Live classes and communication (P1) — complete at the app layer

Built behind a `LiveClassProvider` adapter. Two providers exist: `demo` (Jitsi,
link-based, the default) and `livekit` (WebRTC, token-based). LiveKit mints a
per-participant access token at join (host gets `roomAdmin`) and renders in an
in-app classroom (`/live-class/:id`) with mic/camera/screen-share and leave.
Scheduling, join authorization, attendance and the calendar are provider-agnostic
and unchanged.

| Item | Status | Evidence |
| --- | --- | --- |
| Schedule live classes | Done | `live-class` feature; instructor panel in course-details |
| Instructor and student roles | Done | manage = staff/creator; join = staff/creator/enrolled; LiveKit host = `roomAdmin` in the token |
| Embed a virtual classroom | Done | Jitsi room on join (demo); in-app LiveKit classroom scaffold (`live-classroom` page) |
| Screen share / mic-cam / chat / raise-hand | Done (provider) | Jitsi delivers all today; the LiveKit classroom has mic/camera/screen-share controls |
| Track attendance and session duration | Done | `live_class_attendance` interval rows; summary endpoint; leave closes the interval |
| Class announcements | Done | reuses `announcement` + scheduling notification |
| Post-class resources and materials | Done | `live_class_resources` per class; host CRUD in the manage panel, participants read |
| Instructor speaker/share control | Done | `moderate` endpoint + provider seam; LiveKit toggles publish / removes via RoomService; classroom host controls |
| Live polls and questions | Done | `live_class_polls` + votes; host create/open/close with live results; participants vote in the classroom |
| Class recordings (consent/retention) | Done | `live_class_recordings`: consent required to start, retention window, attach URL, delete; students see only 'available' |

Acceptance: students join only sessions they're authorised to attend (enforced);
host moderation and recording consent/retention are enforced server-side. Remaining
for a live LiveKit deployment: automated egress capture (the control plane is done),
webhook-driven attendance, and a target-load / browser test pass.

## 6. Instructor and administrator management (P0)

| Item | Status | Evidence |
| --- | --- | --- |
| User management (create, edit, suspend) | Verify | handled in the IAM backend; confirm suspend path |
| Roles (admin, instructor, student, configurable) | Done | `user-role` feature; RBAC model |
| Course / module / lesson management | Done | see section 2 |
| Enrolment (individual or group) | Done | individual via `enrollment/enroll`; group via `POST enrollment/bulk` (per-row enrolled/skipped/failed), assign-students drawer on course details |
| Assign instructors to courses/classes | Done | `teacher-students`, assign-teachers |
| Create quizzes, assignments, exams | Done | `assessment` + `question-bank` |
| Reporting on student/course performance | Done | `reporting` feature (`/reports/courses`) + `/reports` dashboard; per-assessment report; per-learner history |
| Announcements and notifications | Done | `announcement` + `notification` |
| Certificate templates and eligibility | Partial | issue + configurable completion rules; printable template basic, no template editor |
| Platform settings (categories, permissions, config) | Partial | branding/settings exist; course-category catalog added (`category` feature + `/categories` CRUD, manager under Settings → Customize, course-upload picker). Permissions config still deferred (auth) |
| Administrative actions auditable | Done | `audit` feature (assessments, announcements, certificates, question banks) |

## 8. Technical, security, operational (P0)

| Item | Status | Evidence |
| --- | --- | --- |
| Authentication and password recovery | Done | Supabase OAuth (`core/auth`), forgot-password page |
| Role-based access control (model) | Done | roles/permissions model exists |
| Enforcement on every relevant endpoint | Partial | IAM↔Logic JWT verification confirmed working (shared HS256 secret); first course-access gate live on `POST /file/get-blob` downloads. Most other routes still trust client-sent ids (deferred) |
| Secure video / file delivery | Partial | R2-backed; downloads now access-checked server-side (`/file/get-blob`). Inline video streaming still serves a direct URL — a signed-URL / tokenised-stream scheme is the remaining piece |
| API validation and rate limiting | Partial | `helmet` + `express-rate-limit` global (100 / 30s); per-route input validation uneven |
| Audit logs for admin actions | Done | `audit` feature |
| GDPR personal-data handling (export/delete) | Done | `privacy` feature (`/privacy/export`, `/privacy/delete`) + Settings → Privacy; identity stays in IAM |
| Error monitoring and logging | Partial | server logging present; no external error monitor wired |
| Automated tests for critical permissions/workflows | Partial | grading (score/pass, no key leak, attempt limits, cross-user), reporting weighting, privacy export/erase, and enrolment (individual + bulk + prerequisite gating) covered by Vitest; certificate eligibility and notification fan-out still uncovered |

## First-milestone gate (MUST_HAVE §13)

Steps 1 to 7 of the definition of done work end to end today: a course is
created and published, lessons and videos are added, a student enrols, opens a
lesson and resumes it, completes an assessment, the attempt is stored and
graded, and both sides see progress. Step 8 (permissions prevent unauthorised
viewing or result changes) is the remaining gate and is the deferred auth work.

## What to build next (excludes IAM permission enforcement)

Ordered by value against the milestone, each safe and bounded:

1. **Extend test coverage (§8).** Vitest now covers grading, reporting,
   privacy, and enrolment (individual + bulk + prerequisite gating). Still
   uncovered: certificate eligibility and the notification fan-out. Adding
   these completes the §13 "appropriate tests" gate.

2. **API input validation at boundaries (§8).** Partial today: `helmet` and rate
   limiting are global, but per-route body/param validation is uneven. Add
   validation at the write endpoints (assessments, enrolment, question banks)
   so malformed input is rejected before it reaches the service.

Done since this document was first written: **instructor/admin reporting
dashboard (§6)** — `/reports`, scoped by role; **GDPR export and deletion
(§8)** — `privacy` feature plus a Settings → Privacy tab; and a first round of
**automated tests (§8)** for grading, reporting and privacy (30 Vitest specs).

Deferred by decision: **backend permission enforcement (§6/§8, §13 step 8).** It
is the single highest-impact remaining P0, but it is cross-cutting and spans the
IAM backend. When picked up, scope it in stages (enforce ownership on
grade-changing and content-mutating endpoints first, behind the existing token)
rather than a blanket rollout, to avoid locking users out.

Shipped since: **live classes §5 Phase 5a** (scheduling, join authorization,
attendance, calendar) and a **LiveKit 5b scaffold** (provider + token mint +
in-app classroom); the §3 learning calendar it had blocked is live.
