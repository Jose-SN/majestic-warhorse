# Mentorship Workflows (Planned)

**Status:** Planned — implement after Sunday school Phases 0–4  
**Product:** [SUNDAY_SCHOOL_AND_MENTORSHIP.md](../product_requirements/SUNDAY_SCHOOL_AND_MENTORSHIP.md)  
**Phases:** [IMPLEMENTATION_PHASES_CLAUDE.md](../product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md) Phase 5+

---

## 1. Admin — enable mentorship

```text
Org settings → enable mentorship programme
  → Create programme instance (e.g. “Youth mentoring 2026”)
  → Assign mentors (teacher role)
  → Enroll mentees (student role) or link via mentor_assignments
```

---

## 2. Mentor — caseload

```text
Mentorship → Caseload
  → See assigned mentees
  → Open mentee → schedule 1:1 session
  → After session: session log (attendance_records) + notes
  → Update checkpoints / learning_goals
```

---

## 3. Mentee — sessions and progress

```text
My mentorship
  → Upcoming 1:1 (join link if online)
  → Session history
  → Checkpoint progress
  → Announcements from mentor/programme
```

---

## 4. Pathway badge

```text
When checkpoint rules met
  → Admin/mentor issues pathway badge (certificates engine)
  → Mentee downloads / verifies code
```

---

## Screens (FE targets)

| Screen | Route (suggested) | Roles |
|--------|-------------------|--------|
| Caseload | `/mentorship` | mentor, org |
| Mentee detail | `/mentorship/mentees/:id` | mentor, org |
| My mentorship | `/mentorship/me` | mentee |
| 1:1 session | session detail shared with SS session UI | both |

**Nav:** Show only when programme flag `mentorship_1to1` is on.
