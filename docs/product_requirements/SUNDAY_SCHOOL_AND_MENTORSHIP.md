# Sunday School (P0) and Mentorship (P1)

**Status:** Planned (not implemented)  
**Audience:** Product + engineers / Claude  
**Kernel:** [MULTI_PROGRAMME_KERNEL.md](./MULTI_PROGRAMME_KERNEL.md)  
**Phases:** [IMPLEMENTATION_PHASES_CLAUDE.md](./IMPLEMENTATION_PHASES_CLAUDE.md)  
**Architecture:** [PROGRAMME_KERNEL_ARCHITECTURE.md](../service_architecture/PROGRAMME_KERNEL_ARCHITECTURE.md)

---

## Priority

| Priority | Focus | Depth |
|----------|--------|--------|
| **P0** | UK **Sunday school** (hybrid online + in-person) | Full ops loop |
| **P1** | **Mentorship** / guidance | 1:1 + caseload + checkpoints |
| **P2** | Online courses, church, university, online school, IELTS, custom | Template stubs only |

Do **not** build gradebook, IELTS mocks, or university transcripts in P0/P1.

---

## P0 — Sunday school (hybrid)

### Personas

| Persona | Role string / model | Notes |
|---------|---------------------|--------|
| Church admin | `organization` | Enables programme, age bands, cohorts |
| Leader | `teacher` (label: Leader) | Register, notes, lessons, assessments |
| Parent | `parent` (new) | Portal; owns child profiles |
| Child | `child_profiles` | No login under 13 by default |

### Hybrid capability map

| Capability | In-person (hall) | Online | Shared |
|------------|------------------|--------|--------|
| Student management | Roster on tablet | Same | Enroll, leaders, age bands |
| Sessions | `delivery=in_person` | `online` + meeting URL | Weekly Sunday generator; `hybrid` allowed |
| Register | Mark in hall | Mark remote | Same `attendance_records` |
| Session notes | After class | Same | `leaders_only` vs `parent_summary` |
| Chapters / lessons | Teach from chapter | Open online | Cohort lesson plan → `chapter_id` |
| Assessment tracking | Quiz on tablet | Via parent/child link | Completion/outcome — **not** gradebook |
| Announcements | Mid-week prep | Same | Prefer notify parents |
| Awards | End of term | Same | Attendance and/or assessment rules |

**Hybrid rule:** Same cohort workspace tabs for hall and online. Hall UI must be phone/tablet friendly. True no-network offline sync is **out of scope** for P0.

### Weekly loop

1. Admin enables `sunday_school` → age bands → cohort (e.g. Primaries).
2. Parents register; children as profiles; consent; enroll.
3. Generate Sunday sessions for the term.
4. Leader takes register (+ session notes).
5. Lesson = linked course chapter; optional light quiz.
6. Announcements → parents.
7. Term awards via credentials engine.

### Student management (required)

- Create/edit child profiles; link parents; enroll/withdraw/move age band.
- Assign leaders to cohorts.
- Leader sees own cohort only; org sees all.
- Reuse directory/invite patterns: `src/app/pages/directory-page/`, invite pages.

### Chapters + assessment tracking (required)

- Attach course to cohort; lesson plan maps Sunday → chapter.
- Light quizzes via existing `questionnaire-api.service.ts` (cohort/session scoped).
- Leader tracking: assigned / started / completed / outcome; who has not attempted.
- Parents see published completion only.

### Copy

Group / Leader / Child / Register / Sunday session.

### Acceptance (P0 done when)

- [ ] Mix of hall and Zoom Sundays in one term
- [ ] Leader marks register in under one minute on mobile
- [ ] Session notes saved; parent sees summary only when allowed
- [ ] Sunday has a chapter; quiz tracked per child
- [ ] Parent portal shows own child’s attendance + lesson link
- [ ] Enrollment blocked without required consents (SS default on)

---

## P1 — Mentorship

### Personas

Org admin, mentor (`teacher` + Mentor label), mentee (`student`).

### Loop

1. Enable `mentorship` programme.
2. `mentor_assignments` (evolve `teacher_students`) + optional batch cohort.
3. Schedule `session_kind=one_to_one` (+ workshop later).
4. Session log via `attendance_records`.
5. Goals/checkpoints on `learning_goals`.
6. Pathway badge via same certificates engine.

### Reuse from P0

Programme / cohort / session / attendance / notes / announcements / credentials. Add caseload UI + 1:1 kind + checkpoints only.

### Copy

Mentor / Mentee / Session / Checkpoint / Session log.

### Acceptance (P1 done when)

- [ ] Mentor sees caseload and schedules 1:1
- [ ] Session log recorded
- [ ] Checkpoint/goal progress visible to mentor and mentee
- [ ] Pathway badge can issue from checkpoint rules

---

## P2 — Later (do not implement UX yet)

| Template | When activated |
|----------|----------------|
| `online_courses` | Course cohorts + completion certs |
| `church` | Like SS without age bands/guardians |
| `university` / `online_school` | Needs **gradebook** module |
| `ielts` | Skill fields on `learning_goals` + mocks |

Seed template rows now; flags off; no nav.

---

## Non-goals (P0/P1)

- Academic gradebook / transcripts / IELTS official exam hosting
- In-app WebRTC; payments; separate apps per vertical
- Child login under 13 (default off)
- Claiming statutory safeguarding accreditation (support records only)

---

## Safeguarding product controls (UK kids)

Build fields and access control — not legal advice:

- Guardian links + org approval
- Versioned `consent_records`; gate SS enrollment
- Parents see only their children; leaders see own cohort
- Restricted medical/allergy notes — leaders/org only
- Photo consent field for future media
- Audit who marked register / exported CSV
