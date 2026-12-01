# Programme Kernel Architecture (Planned)

**Status:** Planned — extend Majestic Logic (`majestic-warhorse-backend`), not in this SPA repo  
**Product:** [MULTI_PROGRAMME_KERNEL.md](../product_requirements/MULTI_PROGRAMME_KERNEL.md)  
**Existing learning model:** [LEARNING_ARCHITECTURE.md](./LEARNING_ARCHITECTURE.md)

---

## Relationship to today

| Exists today | Programme kernel adds |
|--------------|----------------------|
| `user_roles` (org_admin/teacher/student) | `parent` role; `child_profiles` |
| `teacher_students` | `mentor_assignments` (typed; keep sync or migrate) |
| `courses` / `chapters` / files | `cohort_lesson_plan` → chapter |
| `questions` / `answers` / `answer_feedback` | Cohort/session-scoped light assessments + progress API |
| `statuses` (progress) | Unchanged; still useful for chapter completion |
| No classes/sessions/attendance | Full programme → cohort → session → attendance stack |

**AuthZ:** All new routes require JWT + org-scoped RBAC (today many course/roster routes lack this — harden as you touch them).

---

## Planned tables

| Table | Purpose | Key columns |
|-------|---------|-------------|
| `organization_settings` | Templates, timezone | `organization_id`, `enabled_templates[]`, `timezone` |
| `programme_templates` | Seed catalogue | `id` (`sunday_school`, `mentorship`, …), default `feature_flags` JSONB, copy keys |
| `programme_instances` | Live programme | `organization_id`, `template_id`, `name`, `starts_on`, `ends_on`, `feature_flags` override |
| `age_bands` | SS age groups | `organization_id`, `name`, `sort_order`, age range optional |
| `classes` (cohorts) | Group/batch | `programme_instance_id`, `age_band_id` nullable, `name`, `course_id` nullable, leader refs |
| `class_enrollments` | Membership | `class_id`, `student_user_id` **or** `child_profile_id`, `status` |
| `child_profiles` | Minors | `organization_id`, `display_name`, `date_of_birth`, restricted notes, `photo_consent` |
| `guardian_links` | Parent↔child | `parent_user_id`, `child_profile_id`, `consent_status`, `relationship` |
| `consent_records` | Versioned consent | `guardian_link_id` or child, `consent_type`, `version`, `accepted_at` |
| `class_sessions` | Occurrences | `class_id`, `session_kind` (`group`\|`one_to_one`\|`workshop`), `delivery` (`in_person`\|`online`\|`hybrid`), `meeting_url`, times, `status` |
| `attendance_records` | Register / log | `session_id`, subject id (user or child), `status`, `marked_by`, `note` |
| `session_notes` | Leader notes | `session_id`, `author_id`, `body`, `visibility` |
| `cohort_lesson_plan` | Term map | `class_id`, `session_id` or date, `chapter_id`, sort |
| `mentor_assignments` | Mentorship graph | `programme_instance_id`, `mentor_id`, `mentee_id`, `organization_id` |
| `learning_goals` | Checkpoints / later IELTS | `programme_instance_id`, subject id, `title`, `target`, `progress` |
| `announcements` | Messaging | `organization_id`, `programme_instance_id` / `class_id`, audience, body |
| `certificates` | Awards | subject, rules snapshot, `verification_code`, `pdf_storage_key` |

Assessments: prefer extending `questions`/`answers` with `class_id` / `session_id` nullable FKs rather than a parallel quiz system in P0. Add `assessment_progress` as API aggregation over answers + feedback.

---

## ER (core)

```mermaid
erDiagram
  programme_templates ||--o{ programme_instances : seeds
  programme_instances ||--o{ classes : contains
  age_bands ||--o{ classes : optional
  classes ||--o{ class_enrollments : has
  child_profiles ||--o{ class_enrollments : enrolled
  child_profiles ||--o{ guardian_links : linked
  classes ||--o{ class_sessions : schedules
  class_sessions ||--o{ attendance_records : marked
  class_sessions ||--o{ session_notes : notes
  classes ||--o{ cohort_lesson_plan : plans
  courses ||--o{ classes : curriculum
  chapters ||--o{ cohort_lesson_plan : lesson
```

---

## Planned API surface (Logic)

Document final payloads in [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) when implemented. Intended prefixes:

| Area | Suggested paths |
|------|-----------------|
| Settings / templates | `GET/PUT /organization/settings`, `GET /programme-templates` |
| Programmes | `CRUD /programmes`, `GET /programmes/:id` |
| Age bands | `CRUD /age-bands` |
| Cohorts | `CRUD /classes` (or `/cohorts`), enrollments sub-routes |
| Children / guardians | `/child-profiles`, `/guardian-links`, `/consent-records` |
| Sessions | `CRUD /sessions`, `POST /sessions/generate-weekly` |
| Attendance | `PUT /sessions/:id/attendance` (bulk), `GET .../reports`, CSV |
| Notes | `CRUD /sessions/:id/notes` |
| Lesson plan | `GET/PUT /classes/:id/lesson-plan` |
| Assessment progress | `GET /classes/:id/assessment-progress` |
| Announcements | `CRUD /announcements` |
| Mentorship | `CRUD /mentor-assignments`, goals under `/learning-goals` |
| Certificates | `POST /certificates/issue`, `GET /certificates/verify/:code` |

All writes: Bearer JWT + org match + permission (e.g. `class.manage`, `attendance.mark`, `parent.view_child`).

---

## Template seed (required at Phase 0)

```text
sunday_school, mentorship, online_courses, church,
university, online_school, ielts, custom
```

Only `sunday_school` (then `mentorship`) get product UX; others exist so enabling later needs **no migration**.

---

## FE consumption

SPA calls Logic only (`environment.majesticWarhorseApi`). See [PROGRAMME_FE_IMPLEMENTATION.md](../frontend_architecture/PROGRAMME_FE_IMPLEMENTATION.md).
