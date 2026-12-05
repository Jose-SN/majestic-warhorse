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

- [ ] Create, edit, publish, unpublish and archive courses.
- [ ] Organise courses into modules, sections, chapters and lessons.
- [ ] Upload and manage video lessons.
- [ ] Upload PDFs, documents, presentations and images.
- [ ] Add external learning resources and links.
- [ ] Support free and paid courses, if required by the business model.
- [ ] Add course descriptions, thumbnails, learning objectives and metadata.
- [ ] Configure course prerequisites.
- [ ] Control student enrolment and course access.
- [ ] Track lesson completion.
- [ ] Save lesson and video playback position; allow students to resume.
- [ ] Search, sort and filter courses.
- [ ] Allow students to bookmark courses and lessons.

**Acceptance considerations**

- Only authorised users can create or modify course content.
- Published content is visible only to eligible users.
- Students can resume a lesson without losing their previous position.
- Archiving a course does not accidentally delete historical student records.

---

## 3. Student learning experience

**Priority: P0 – Core LMS**

- [ ] Personalised student home dashboard.
- [ ] Enrolled courses and course progress.
- [ ] Video player with playback speed controls.
- [ ] Resume from last watched position.
- [ ] Lesson notes and bookmarks.
- [ ] Downloadable learning resources, subject to access permissions.
- [ ] Course announcements.
- [ ] Learning calendar and upcoming classes.
- [ ] Learning history.
- [ ] Notifications and reminders.
- [ ] Responsive experience for desktop, tablet and mobile.
- [ ] Certificates after configured course completion requirements are met.

**Acceptance considerations**

- The dashboard shows relevant current learning activity and clear next steps.
- Progress is consistent across devices and sessions.
- Students cannot access course materials they are not authorised to view.
- Completion rules are explicit and configurable rather than inferred from video watch time alone.

---

## 4. Assessments and evaluation

**Priority: P0 – Core LMS**

- [ ] Multiple-choice questions.
- [ ] True/false questions.
- [ ] Multiple-answer questions.
- [ ] Short-answer questions.
- [ ] Descriptive assignments.
- [ ] Timed assessments.
- [ ] Reusable question banks.
- [ ] Randomised questions and answer order where appropriate.
- [ ] Automatic grading for supported question types.
- [ ] Manual grading for assignments and descriptive responses.
- [ ] Assessment history and attempt tracking.
- [ ] Instant feedback and answer explanations.
- [ ] Configurable pass marks and retake limits.
- [ ] Assessment and performance reports.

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

- [ ] Schedule live classes.
- [ ] Support instructor and student roles.
- [ ] Embed a virtual classroom in the application.
- [ ] Support screen sharing.
- [ ] Provide microphone and camera controls.
- [ ] Provide student chat.
- [ ] Support raise-hand functionality.
- [ ] Allow instructors to control who can speak or share.
- [ ] Support live polls and questions.
- [ ] Track attendance and session duration.
- [ ] Support class recordings, subject to consent and retention rules.
- [ ] Provide class announcements.
- [ ] Make post-class resources and materials available.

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

- [ ] AI tutor that answers questions using authorised course materials.
- [ ] AI-generated lesson summaries.
- [ ] AI quiz generation from uploaded content.
- [ ] AI flashcard generation.
- [ ] AI explanations for incorrect answers.
- [ ] Personalised learning recommendations.
- [ ] Knowledge-gap identification.
- [ ] Adaptive learning paths.
- [ ] AI-powered revision planner.
- [ ] Teach-back mode to evaluate student explanations.
- [ ] Instructor insights from class questions and assessment results.

**AI quality and safety requirements**

- Ground course-specific answers in authorised course material where possible.
- Show source references for answers based on uploaded course content.
- Respect organisation, course and user permissions during retrieval.
- Do not expose another student's data or private instructor content.
- Distinguish measured results from AI-generated estimates.
- Allow users to report incorrect or unsuitable AI responses.
- Log appropriate evaluation and usage data without collecting unnecessary personal information.
- Do not claim to infer understanding from webcam facial analysis or time-on-screen alone.

---

## 8. Technical, security and operational requirements

**Priority: P0 – Production foundations**

- [ ] Secure authentication and password recovery.
- [ ] Role-based access control.
- [ ] Organisation-, course- and user-level data permissions where applicable.
- [ ] Secure video delivery and access control.
- [ ] Private file storage and controlled downloads.
- [ ] Database backups and recovery procedures.
- [ ] API validation and rate limiting.
- [ ] Audit logs for important administrative actions.
- [ ] GDPR-compliant personal data handling.
- [ ] Recording consent, retention and deletion controls.
- [ ] Error monitoring and application logging.
- [ ] Responsive design and accessibility.
- [ ] Performance optimisation.
- [ ] Support for expected concurrent users.
- [ ] Reliable video streaming and reconnection.
- [ ] Secrets and provider API keys stored server-side.
- [ ] Automated tests for critical permissions and workflows.

**Acceptance considerations**

- No privileged API keys are exposed in the Angular application.
- All sensitive operations validate identity, permissions and ownership on the server.
- Private media is not exposed through permanent public URLs.
- Backup and restore procedures are documented and tested.
- Errors are observable without logging passwords, tokens or unnecessary personal data.

---

## 9. Recommended application pages

### Student application

- [ ] Home dashboard
- [ ] My courses
- [ ] Course details
- [ ] Lesson workspace
- [ ] Live classroom
- [ ] Assessments
- [ ] AI study assistant
- [ ] Learning insights
- [ ] Certificates
- [ ] Profile and settings

### Instructor application

- [ ] Instructor dashboard
- [ ] My courses
- [ ] Course and lesson editor
- [ ] Live classroom
- [ ] Assessment builder
- [ ] Assignments and grading
- [ ] Student insights
- [ ] Attendance
- [ ] Profile and settings

### Administrator application

- [ ] Admin dashboard
- [ ] Course management
- [ ] User management
- [ ] Instructor management
- [ ] Live class management
- [ ] Assessment management
- [ ] Reports and analytics
- [ ] Certificates and categories
- [ ] Roles and permissions
- [ ] Platform settings

These are logical areas, not necessarily separate applications. Reuse components and route structures where appropriate.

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

- [ ] AI study assistant
- [ ] AI summaries and quiz generation
- [ ] Course-content retrieval (RAG)
- [ ] Personal learning profile
- [ ] Knowledge-gap identification
- [ ] Adaptive recommendations

### Phase 4 – Learning intelligence

**Goal:** Improve retention and instructional decisions.

- [ ] Teach-back assessment
- [ ] Knowledge retention tracking
- [ ] Adaptive learning paths
- [ ] Live class intelligence
- [ ] Automated revision planning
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
