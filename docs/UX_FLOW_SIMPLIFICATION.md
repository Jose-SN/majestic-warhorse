# UX flow review and simplification proposal

Reviewer notes on the current user flows (courses, people, approvals, course edit,
assessment) and a simpler target for each. Based on the code as it stands on
`chore/angular-18-to-21`. This is a proposal to discuss, not a committed plan.

## How to read this

Each section has:

- **Today** — the flow a real user walks through now, step by step.
- **Problems** — where it trips people up or duplicates itself.
- **Simpler** — a target flow that does the same job with fewer screens and one way to do each thing.

A recurring theme: there are several half-built or duplicate surfaces for the
same task. Picking one and deleting the rest is most of the win.

## Dead and duplicate routes (fix this first)

These routes are defined in `app-routing.module.ts` but nothing in the live UI
navigates to them. The only references are commented-out sidebar links or the
route table itself.

| Route | Component | Status | Live equivalent |
| ----- | --------- | ------ | --------------- |
| `/invite-teacher` | `InviteTeacherComponent` | Orphaned | None. Teachers self-join. |
| `/invite-student` | `InviteStudentComponent` | Orphaned | None. Students self-join. |
| `/assign-teacher` | `StudentTeacherAssignListComponent` + assign dialog | Orphaned | Directory → Manage |
| `/assessment` | `QuestionnaireComponent` | Orphaned | Course details → Questionnaire tab |

The assign dialog (`AssignTeachersComponent`) is only reachable from the orphaned
`/assign-teacher` page, so the app currently ships two different ways to assign a
teacher to a student: the dialog (dead) and the full-page Manage screen (live).

**Action:** decide keep-or-cut for each, then either wire it into the nav on
purpose or delete the route, component, and its spec. Carrying dead screens makes
the app read as more complex than it is and doubles the surface to maintain.

## 1. Onboarding and roles

### Today

- An organization logs in with an org account and lands straight on the dashboard.
- A teacher or student signs up, then goes through `/org-picker`: pick an
  organization and a role intent (teacher or student). They self-register onto
  the roster with status `pending`.
- The org admin later approves them from the Approvals screen.

There is no working "invite" path. The invite pages exist but are unreachable.

### Problems

- Onboarding is self-join only, but the codebase still carries invite screens as
  if invite were a second supported path. A reader cannot tell which is real.
- The role intent, org pick, roster registration, and approval are spread across
  org-picker, the roster backend, and the Approvals screen.

### Simpler

- Commit to one onboarding model. If self-join is the product, delete the invite
  screens. If invite is wanted, wire one "Add person" action in the People
  section (see §4) that creates the roster row directly, and drop org-picker role
  intent in that case.
- Keep org-picker only for the genuine multi-org case (a user who belongs to more
  than one organization).

### Recommendation

Commit to self-join. Three things point the same way:

- Self-join through org-picker is the only path that works today. Invite was never
  wired up.
- The invite screens are already gone. The dead-routes cleanup deleted
  `invite-teacher` and `invite-student` and their routes, so the code now carries
  one onboarding model, not two.
- The pending/approve gate already gives an admin control over who ends up on the
  roster, which is the main thing invite would have bought.

Build invite only if a real need shows up later: an organization that does not want
to appear in public self-join, or seat-controlled enrollment. If that happens, add a
single "Add person" action on the People screen (§4) that creates the roster row
directly. Do not bring back the two deleted pages.

## 2. Course list (`/courses`)

### Today

- `CoursesService.getCourseList()` branches by role: org, teacher, and student
  each run a different set of queries.
- Results are enriched with completion percentages, then rendered.
- "Open Course" does not navigate directly. It pushes the selected course onto a
  `Subject` in `DashboardService`; the shell component (`DashboardComponent`)
  subscribes and calls `router.navigate(['/course-details'], { state: { selectedCourse } })`.

### Problems

- Opening a course relies on router `state` plus a shared `Subject`. On a hard
  refresh or a shared deep link, `state` is gone and the details page has no
  course to show.
- The indirection (list → service subject → shell → router) is hard to follow and
  easy to break.

### Simpler

- Open a course with a normal link: `/course-details/:id`. Load the course by id
  from the courses store on arrival. This makes refresh and deep links work and
  removes the `Subject` hop.
- Keep the role-branched queries in the service; that logic is real and belongs
  there.

## 3. Course create and edit (`/course-upload`)

### Today

One long page holds the whole course:

1. Cover image upload, title, description, access (public/private).
2. A list of chapters. Each chapter has a title, one or more videos (file upload
   or external URL), and attachments.
3. "Add chapter" validates the form before adding another.
4. Save publishes and routes back to `/courses`. Edit is the same page with
   `?courseId=`.
5. Delete uses the browser's native `window.confirm`.
6. A right-hand pane toggles between a live preview and a "recent courses" list.

### Problems

- Everything is on one screen with nested add buttons, so a long course becomes a
  very tall form.
- Validation only fires on save (and on add-chapter), so a user learns what is
  missing at the end, not as they go.
- No draft or autosave: navigating away loses work.
- `window.confirm` for delete is inconsistent with the rest of the app's dialogs.
- The "recent courses" pane repeats the Courses list in a second place.

### Simpler

- Keep the single-page editor (teachers generally prefer one scrollable form to a
  wizard here), but:
  - Show inline validation per field as the user fills it, not only on save.
  - Add a visible draft save so work survives navigation.
  - Replace `window.confirm` with the app's confirmation dialog.
  - Drop the "recent courses" pane; the Courses list already does that job. Use
    the freed space for the preview only.

## 4. People: Directory and Approvals

### Today

Two separate sections manage the same people at different life stages:

- **Directory** (`/directory/teachers`, `/directory/students`): active members
  only. Each row has a single "Manage" action that opens a dedicated full page
  (`view-assigned-students` / `view-assigned-teachers`) with assigned and
  unassigned tabs, multi-select, and save.
- **Approvals** (`/approval/teachers`, `/approval/students`): pending members
  only. Select and bulk-approve.

Tab visibility depends on role: an org sees teachers and students; a teacher sees
only students.

### Problems

- The same person lives in two different screens depending on status (pending vs
  active). An admin who wants to find "Jane" has to know whether she is approved
  yet to know which screen to open.
- Assigning a teacher to a student is a full-page navigation away from the list,
  and (per §0) there is a second, dead assign UI with a different interaction
  model.

### Simpler

- Merge Directory and Approvals into one **People** screen with a status filter
  (All / Pending / Active / Suspended) and teacher/student tabs.
- Approve inline from the row when a person is pending. No separate Approvals
  route.
- Assign from a side drawer on the row instead of a full-page jump. Keep one
  assign interaction (the Manage screen's assigned/unassigned model) and delete
  the dialog-based one.
- This collapses four routes (`/directory/*`, `/approval/*`) and two manage pages
  into one screen with filters and a drawer.

## 5. Assessment

### Today

Assessment lives inside Course details as tabs, not as its own page:

- **Questionnaire** tab: a teacher (or org) builds the question set for the course.
- **Assessment** tab: a student takes the test.
- **Answers** tab: review submissions.

The standalone `/assessment` and `/questionnaire` routes are orphaned; the real
feature is the embedded tabs on `/course-details`.

### Problems

- The embedded model is actually the right one. The confusion is only the two
  dead standalone routes suggesting a second, separate assessment area.

### Simpler

- Keep assessment as tabs on Course details. Delete the standalone `/assessment`
  route and, if unused elsewhere, the `/questionnaire` route.
- Gate the tabs by role as they already are (teacher builds, student takes,
  reviewers see answers).

## Suggested order of work

1. **Delete or wire the dead routes** (§0). Lowest risk, biggest drop in apparent
   complexity. Pure cleanup once keep-or-cut is decided.
2. **Open course by id** (§2). Fixes a real refresh/deep-link bug and removes the
   `Subject` indirection.
3. **Merge Directory + Approvals into People** (§4). Largest UX gain; needs design.
4. **Course editor inline validation + draft save** (§3). Incremental; the page
   stays, the feedback improves.
5. **Settle onboarding** (§1). Product decision (invite vs self-join) before any
   more code.

Each item is independent, so they can land in separate PRs.
