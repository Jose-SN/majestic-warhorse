# Sunday School Workflows (Planned)

**Status:** Planned  
**Product:** [SUNDAY_SCHOOL_AND_MENTORSHIP.md](../product_requirements/SUNDAY_SCHOOL_AND_MENTORSHIP.md)  
**Existing MVP loop:** [USER_WORKFLOW.md](./USER_WORKFLOW.md)

---

## 1. Church admin — set up Sunday school

```text
Login as organization
  → Enable Sunday school programme
  → Create age bands (Creche, Beginners, Primaries, Juniors, Seniors)
  → Create cohort (e.g. Primaries) + assign leaders
  → Attach course for term curriculum (optional until Phase 4)
  → Generate Sunday sessions for term (in_person default)
```

---

## 2. Parent — register child

```text
Parent signs up / accepts invite
  → Org approves parent role
  → Create or confirm child profile
  → Accept required consents
  → Org/leader enrolls child into age-band cohort
  → Parent portal shows group, upcoming Sunday, attendance
```

**Gate:** Without required consents, enrollment stays inactive (SS default).

---

## 3. Leader — Sunday in the hall (offline / in-person)

```text
Open cohort → today’s session (delivery=in_person)
  → Register tab: mark Present / Absent / Late / Excused
  → Lessons: open today’s chapter on phone/projector
  → Optional: run light quiz on tablet
  → Notes: write leaders_only + optional parent_summary
  → Done
```

---

## 4. Leader — online Sunday

```text
Same as hall, but delivery=online
  → Share / open meeting_url (Meet/Zoom)
  → Mark register during or after session
  → Parents/children join via parent portal “Join” link
```

---

## 5. Leader — assessment tracking

```text
Assessments tab
  → See who completed / not started / outcome
  → Filter by session or term
  → Publish outcomes parents may see
```

---

## 6. Parent — weekly check-in

```text
Parent portal
  → Upcoming Sunday (hall vs online + join link)
  → Attendance history for own children
  → Lesson chapter link
  → Announcements
  → Published assessment status
```

---

## 7. Admin — reports and awards

```text
Reports: attendance % by child / cohort / term → CSV
  → End of term: issue attendance / completion awards
```

---

## Screens (FE targets)

| Screen | Route (suggested) | Roles |
|--------|-------------------|--------|
| Programmes | `/programmes` | org |
| Cohort workspace | `/programmes/:id/cohorts/:cohortId` | org, leader |
| Register | tab on cohort / session | leader, org |
| Parent portal | `/parent-portal` | parent |
| Timetable / This Sunday | `/timetable` or cohort Sessions | leader, parent (read) |

Cohort tabs: **Roster | Sessions | Register | Notes | Lessons | Assessments | Announcements**
