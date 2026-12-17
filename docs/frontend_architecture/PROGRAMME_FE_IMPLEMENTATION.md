# Programme FE Implementation (Planned)

**Status:** Planned  
**For Claude:** pair with [IMPLEMENTATION_PHASES_CLAUDE.md](../product_requirements/IMPLEMENTATION_PHASES_CLAUDE.md)  
**Shell today:** [FRONTEND-ARCHITECTURE.md](./FRONTEND-ARCHITECTURE.md)

---

## Goals

Add Sunday school (then mentorship) UI on the existing Angular 18 SPA without breaking courses, directory, assessments, or AI Mode.

---

## Placement

```text
src/app/
  pages/
    programmes/           # list + create programme
    programme-cohort/     # cohort workspace (tabs)
    parent-portal/        # parent read-only
    mentorship/           # Phase 5 caseload
    timetable/            # optional top-level “This Sunday”
  services/api-service/
    programmes-api.service.ts
    cohorts-api.service.ts
    sessions-api.service.ts
    attendance-api.service.ts
    children-api.service.ts
    announcements-api.service.ts
    certificates-api.service.ts
  store/
    programmes/           # facade pattern like store/iam/
    attendance/
  shared/services/
    programme-copy.service.ts
```

---

## Routing and nav

1. Add children under `DashboardComponent` in [`app-routing.module.ts`](../../src/app/app-routing.module.ts) using `loadComponent`.
2. Register paths in [`dashboard-routes.config.ts`](../../src/app/pages/dashboard/dashboard-routes.config.ts).
3. Sidenav: [`dashboard-sidepanel`](../../src/app/components/dashboard-sidepanel/) — role + template-flag `@if`.
4. Mirror in [`more-page.component.ts`](../../src/app/pages/more-page/more-page.component.ts).
5. Prefer `:programmeId` / `:cohortId` / `:sessionId` — **do not** use `history.state` like course-details.

### Suggested routes

| Path | Phase | Roles |
|------|-------|-------|
| `/programmes` | 0 | org |
| `/programmes/:programmeId/cohorts/:cohortId` | 0+ | org, teacher |
| `/timetable` | 1 | org, teacher, parent (read) |
| `/parent-portal` | 3 | parent |
| `/mentorship` | 5 | teacher, org, student |

### Nav visibility

| Item | Sunday school | Mentorship | Parent |
|------|---------------|------------|--------|
| Programmes / Groups | yes | yes | no |
| Register (via cohort) | yes | session log | no |
| Parent portal | — | — | yes |
| Mentorship | no | yes | no |
| Gradebook | never in P0/P1 | never | no |

---

## Cohort workspace tabs

Same for in-person and online sessions:

1. Roster (student management)  
2. Sessions  
3. Register  
4. Notes  
5. Lessons (chapters)  
6. Assessments (+ tracking)  
7. Announcements  

Register: large tap targets for hall tablets.

---

## State and API pattern

```text
component → facade → store → effect → *-api.service → Logic API
```

- New features: NgRx slice + facade (see [`store/iam/`](../../src/app/store/iam/)).
- Reuse for lessons/quizzes: [`questionnaire-api.service.ts`](../../src/app/services/api-service/questionnaire-api.service.ts), course chapter UI patterns from [`course-details`](../../src/app/pages/course-details/).
- Do **not** call Logic APIs from components long-term; Phase 0 may use a thin page service if needed, then migrate to facade.

---

## ProgrammeCopyService

Inject and bind labels from `template_id`:

- `sunday_school` → Group, Leader, Child, Register, Sunday session  
- `mentorship` → Batch, Mentor, Mentee, Session log, Session  

---

## Component conventions (CLAUDE.md)

- `standalone: true`, `ChangeDetectionStrategy.OnPush`, `inject()`
- `input()` / `output()` / `signal()` / `computed()`
- `@if` / `@for` in templates
- `takeUntilDestroyed()` for subscriptions
- `--ds-*` tokens only; sentence case labels
- Icon-only buttons need `aria-label`

---

## Out of scope on FE (P0/P1)

- Gradebook screens  
- IELTS skill dashboards  
- Offline-first service worker sync  
- In-app video meeting UI  
- Child login under 13 flows (unless org explicitly enables later)
