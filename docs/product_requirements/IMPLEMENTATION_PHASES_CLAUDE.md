# Implementation Phases — Claude Checklist

**Status:** Planned  
**Use this file** when asking Claude to implement Sunday school / mentorship.  
**Product:** [SUNDAY_SCHOOL_AND_MENTORSHIP.md](./SUNDAY_SCHOOL_AND_MENTORSHIP.md)  
**Kernel:** [MULTI_PROGRAMME_KERNEL.md](./MULTI_PROGRAMME_KERNEL.md)  
**Data/API:** [PROGRAMME_KERNEL_ARCHITECTURE.md](../service_architecture/PROGRAMME_KERNEL_ARCHITECTURE.md)  
**FE:** [PROGRAMME_FE_IMPLEMENTATION.md](../frontend_architecture/PROGRAMME_FE_IMPLEMENTATION.md)

---

## How to use with Claude

1. Implement **one phase at a time**; paste that phase section + links above.
2. Repo split: **FE** = this repo (`majestic-warhorse`); **Logic BE** = separate `majestic-warhorse-backend`; **IAM** = separate.
3. Follow CLAUDE.md: `component → facade → effect → api`; standalone + OnPush; `--ds-*` tokens.
4. Do not start P2 vertical UX or gradebook.
5. After each phase: update `docs/API_DOCUMENTATION.md` FE usage map when APIs exist.

---

## Conventions (every phase)

| Layer | Location |
|-------|----------|
| Logic SQL | Backend `scripts/*.sql` |
| Logic routes | Backend (document contracts in API_DOCUMENTATION) |
| FE API clients | `src/app/services/api-service/*-api.service.ts` |
| FE NgRx | `src/app/store/<feature>/` (mirror `store/iam/`) |
| FE pages | `src/app/pages/<feature>/` |
| Routes / nav | `app-routing.module.ts`, `dashboard-routes.config.ts`, sidenav, `more-page` |
| AuthZ | JWT + org RBAC on **all new** Logic writes |

---

## Phase 0 — Kernel + SS student management

**Goal:** Programme instances, age-band cohorts, enroll children, assign leaders.

### Backend
- [ ] `organization_settings` (timezone default `Europe/London`, `enabled_templates`)
- [ ] Seed `programme_templates` for all IDs; full flags only for `sunday_school` (mentorship flags ready, UI later)
- [ ] `programme_instances`, `age_bands`, cohorts/`classes` + `programme_instance_id`, `class_enrollments`
- [ ] `child_profiles` (minimal fields OK; full consent in Phase 3)
- [ ] Leader assignment on cohort
- [ ] JWT + permission checks

### Frontend
- [ ] Programme admin (create Sunday school programme)
- [ ] Age bands + cohort list/detail (`:programmeId`, `:cohortId`)
- [ ] Roster enroll/withdraw; assign leaders
- [ ] `ProgrammeCopyService` (Group/Leader/Child)
- [ ] Nav entries for Programmes/Groups (org + teacher)

### Verify
- [ ] Church creates Primaries and enrolls two children
- [ ] Mentorship template exists in DB with product UI hidden

### Claude prompt hint
> Implement Phase 0 only per IMPLEMENTATION_PHASES_CLAUDE.md. FE in this repo; document expected Logic API shapes if backend not in workspace.

---

## Phase 1 — Hybrid sessions

**Goal:** Weekly Sundays with `in_person` | `online` | `hybrid`.

### Backend
- [ ] `class_sessions`: `session_kind=group`, `delivery`, `meeting_url`, `starts_at`/`ends_at`
- [ ] Generate weekly Sundays for a term
- [ ] List by date range

### Frontend
- [ ] Cohort → Sessions tab
- [ ] Create/edit session; paste meeting URL when online
- [ ] “This Sunday” / timetable read view

### Verify
- [ ] Term contains both hall and Zoom Sundays

---

## Phase 2 — Register + session notes

**Goal:** Hall and online register; notes; CSV.

### Backend
- [ ] `attendance_records` bulk upsert (present/absent/late/excused)
- [ ] Reports by session/term; CSV export
- [ ] `session_notes` with `visibility` (`leaders_only` | `parent_summary`)

### Frontend
- [ ] Register grid — large tap targets (mobile)
- [ ] Notes editor on session
- [ ] Org/leader reports + CSV download

### Verify
- [ ] Leader marks full Primaries register quickly; exports CSV; saves notes

---

## Phase 3 — Parents, consent, parent portal

**Goal:** Guardian model + read-only portal.

### Backend / IAM
- [ ] Role `parent`; `guardian_links`; `consent_records`
- [ ] Gate SS enrollment on required consents (configurable, default on)
- [ ] Parent read APIs: attendance, sessions, parent_summary notes, later lessons

### Frontend
- [ ] Parent invite/register + org link parent↔child
- [ ] `pages/parent-portal/` — child switcher
- [ ] Nav gated `role === 'parent'`

### Verify
- [ ] Parent sees only own child; cannot see other children

---

## Phase 4 — Chapters, assessments, announcements, tracking

**Goal:** Lesson plan + light quizzes + tracking + parent announcements.

### Backend
- [ ] Cohort ↔ course; `cohort_lesson_plan` or session→`chapter_id`
- [ ] Assessments scoped to cohort/session (extend question/answer model)
- [ ] `assessment_progress` API (assigned/started/completed/outcome)
- [ ] `announcements` with audience guardians/cohort

### Frontend
- [ ] Lessons tab → open chapter (reuse course-details patterns)
- [ ] Assessments tab + leader tracking dashboard
- [ ] Announcements (prefer parents)
- [ ] Parent portal: lesson link + published assessment status

### Verify
- [ ] Sunday has a chapter; quiz tracked; parent notified of announcement

**Reuse:** `src/app/services/api-service/questionnaire-api.service.ts`, `src/app/pages/course-details/`

---

## Phase 5 — Mentorship (secondary)

**Goal:** 1:1 mentorship on same kernel.

### Backend
- [ ] Enable mentorship flags; `mentor_assignments`; `session_kind=one_to_one`
- [ ] `learning_goals` / checkpoints

### Frontend
- [ ] Mentorship nav + caseload
- [ ] Schedule 1:1; session log; checkpoint UI
- [ ] Copy: Mentor/Mentee

### Verify
- [ ] Mentor completes a 1:1 with log + checkpoint update

---

## Phase 6 — Credentials

**Goal:** Shared awards engine.

### Backend
- [ ] `certificates` + rule JSON (attendance threshold; assessment completion; mentorship checkpoints)
- [ ] PDF storage; public verify by code

### Frontend
- [ ] Issue / bulk issue; student/parent download; verify page

### Verify
- [ ] SS attendance award + mentorship badge both issue from same engine

---

## Later — P2 verticals

- [ ] Flip flags for `online_courses`, `church`, `university`, `ielts`
- [ ] Add gradebook / exam mocks only when required
- [ ] No new core tables if kernel was built correctly

---

## Suggested Claude session order

```text
Session 1 → Phase 0 (FE shells + API contracts)
Session 2 → Phase 1
Session 3 → Phase 2
Session 4 → Phase 3
Session 5 → Phase 4
Session 6 → Phase 5
Session 7 → Phase 6
```
