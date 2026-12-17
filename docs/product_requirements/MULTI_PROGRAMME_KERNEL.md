# Multi-Programme Kernel

**Status:** Planned (not implemented)  
**Audience:** Engineers / Claude implementing BE + FE  
**Related:** [SUNDAY_SCHOOL_AND_MENTORSHIP.md](./SUNDAY_SCHOOL_AND_MENTORSHIP.md) · [PROGRAMME_KERNEL_ARCHITECTURE.md](../service_architecture/PROGRAMME_KERNEL_ARCHITECTURE.md)

---

## Purpose

One **extensible learning kernel** so Majestic Warhorse can run many verticals without forking the app.

| Priority | Template | Ship depth now |
|----------|----------|----------------|
| **P0** | `sunday_school` | Full hybrid product |
| **P1** | `mentorship` | Full mentorship loop |
| **P2** | `online_courses`, `church`, `university`, `online_school`, `ielts`, `custom` | Seed stubs + flags only |

**Rule:** Design tables/APIs so P2 activates via `template_id` + feature flags — no schema rewrite.

---

## Kernel capabilities

```text
organisation
  └── programme_instances (from programme_templates)
        └── cohorts (classes)
              ├── enrollments (learners / child_profiles)
              ├── sessions (group | one_to_one; in_person | online | hybrid)
              ├── attendance_records
              ├── session_notes
              ├── lesson_plan → courses/chapters
              ├── light assessments + tracking
              └── announcements
        └── certificates (rule-driven)
```

Plus: `guardian_links`, `consent_records`, `mentor_assignments` (evolve `teacher_students`).

---

## Feature flags (per programme instance)

| Flag | Sunday school | Mentorship | Later (default off) |
|------|---------------|------------|---------------------|
| `age_bands` | on | off | — |
| `guardians` | on | off | under-16 packs |
| `attendance` | on | on (session log) | — |
| `session_notes` | on | on | — |
| `lesson_plan` | on | off | online_courses |
| `assessment_tracking` | on (light) | checkpoints | — |
| `mentorship_1to1` | off | on | — |
| `certificates` | on | on | — |
| `gradebook` | **off** | **off** | university / online_school |
| `exam_mocks` | **off** | **off** | ielts |

---

## Vocabulary (copy dictionary)

Implement `ProgrammeCopyService` keyed by `template_id`.

| Concept | sunday_school | mentorship |
|---------|---------------|------------|
| Programme | Sunday school | Mentorship programme |
| Cohort | Group / class | Batch / caseload |
| Leader | Leader | Mentor |
| Learner | Child | Mentee |
| Session | Sunday session | Session |
| Attendance | Register | Session log |

---

## Non-goals (kernel)

- Separate apps per vertical
- Gradebook / IELTS mocks in P0–P1
- True offline-first (no-network) sync
- In-app WebRTC

---

## Implementation order

See [IMPLEMENTATION_PHASES_CLAUDE.md](./IMPLEMENTATION_PHASES_CLAUDE.md).
