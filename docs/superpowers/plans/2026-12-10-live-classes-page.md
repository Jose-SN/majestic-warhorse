# Live Classes Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/live-classes` to match the mockup using only real data, with category filters and student replays.

**Architecture:** Two small backend additions (category on class lists, a replays endpoint), then a frontend page assembled from a pure view-model and three presentational components. Data reaches the page through the existing live-classes facade.

**Tech Stack:** Express + Postgres + Vitest (backend); Angular 18+, NgRx, Tailwind with `--ds-*` tokens, Karma/Jasmine (frontend).

**Spec:** `docs/superpowers/specs/2026-12-10-live-classes-page-design.md`

Backend paths are relative to `majestic-warhorse-backend/`, frontend paths to `majestic-warhorse/`.

## Global Constraints

- No number or label on the page is invented. No viewer counts, seats, durations or captions.
- No database migration.
- `--ds-*` tokens only, sentence case, WCAG 2.1 AA.
- New components: standalone, `OnPush`, `input()` / `output()`, `@if` / `@for`.
- component → facade → store → effect → `live-classes-api.service`.
- The page keeps loading through the facade on init, as it does now. Moving it to effect-driven loading is out of scope.
- `joinUrl`, `hostUrl` and `recordingUrl` are never returned by list or read endpoints.
- Do not commit unless the user has asked for commits. Backend work currently sits on `feat/private-course-media`.

## Review Focus

1. A recording link that is not `http` or `https` (the attach endpoint accepts any string): no "Watch replay" link is rendered. (Task 4)
2. A Sunday date: it falls in the week that started the Monday before, in local time. (Task 4)
3. Titles with commas, semicolons or newlines: the `.ics` file stays valid. (Task 4)
4. Categories differing only in case or spaces, or missing: one pill each, none for blank. (Task 4)
5. A recording whose course row is gone: the replay still lists, with no course name. (Task 2)

---

### Task 0: Stop leaking meeting links — DONE

`features/live-class/live-class.service.ts`: read methods null all three links, and `join` nulls `hostUrl` and `recordingUrl` for participants. Two tests added; 191 backend tests and the typecheck pass. Uncommitted.

### Task 1: Category and course title on class lists

**Files:** modify `features/live-class/live-class.queries.ts`, `live-class.service.ts`, `live-class.types.ts`; test `tests/live-class.service.test.ts`.

**Produces:** upcoming and managed rows carry `courseTitle: string | null` and `courseCategory: string | null`.

- [ ] **Step 1:** Add test `returns course title and category on both lists`: mock a row with `courseTitle: 'Algebra', courseCategory: 'Maths'`; assert `upcomingForUser('s1')` and `listManaged({userId: 't1', role: 'teacher'})` each return both values, and `null` for both when absent.
- [ ] **Step 2:** `npx vitest run features/live-class` — expected: the new test fails.
- [ ] **Step 3:** `GET_UPCOMING_FOR_USER` gains `LEFT JOIN courses c ON c.id::text = lc.course_id::text`; both queries select `c.course_title AS "courseTitle", c.category AS "courseCategory"`. Qualify the upcoming columns with `lc.` so `id` and `status` are not ambiguous. Map both fields in the service.
- [ ] **Step 4:** Rerun — expected: pass. Run both queries once against the dev database, since the mocks do not check SQL.

### Task 2: `GET /live-classes/replays`

**Files:** modify `live-class.queries.ts`, `live-class.service.ts`, `live-class.controller.ts`, `live-class.routes.ts`, `live-class.types.ts`, `README.md`; test `tests/live-class.service.test.ts`.

**Produces:**

```ts
interface ILiveClassReplay {
  id: string;            // recording id
  liveClassId: string;
  title: string;
  courseId: string;
  courseTitle: string | null;
  courseCategory: string | null;
  hostId: string | null; // live_classes.created_by
  scheduledStart: string;
  url: string;
}
listReplays(actor: Actor, organizationId?: string | null): Promise<ILiveClassReplay[]>
```

- [ ] **Step 1:** Add tests: `passes no org scope for a student` (params `['s1', false, null]`), `scopes an org account to its organisation` (`['o1', true, 'o1']`), `maps a replay whose course is gone` (`courseTitle` and `courseCategory` are `null`), and `requires a user id` (rejects with `LiveClassValidationError`).
- [ ] **Step 2:** `npx vitest run features/live-class` — expected: fail, `listReplays` is not a function.
- [ ] **Step 3:** Add `GET_REPLAYS` with params `(userId, isStaff, orgId)`:
  - from `live_class_recordings r` join `live_classes lc`, left join `courses c`
  - `r.status = 'available' AND r.url IS NOT NULL AND (r.retention_until IS NULL OR r.retention_until > now())`
  - access: an `enrollments` row for the user with `payment_status IN ('free','paid')`; or, when `$2`, `lc.created_by = $1`, `c.created_by::text = $1`, or `lc.organization_id = $3`
  - `ORDER BY lc.scheduled_start DESC LIMIT 50`

  Free courses without enrolment are left out, as in the upcoming list. The controller resolves the organisation id as `managedController` does. Register the route **above** `/:id`.
- [ ] **Step 4:** Rerun — expected: pass. Then call the endpoint against the dev database as a student and as a teacher and check each sees only their courses.

### Task 3: Replays in the frontend store

**Files:** modify `src/app/services/api-service/live-classes-api.service.ts` and `src/app/store/live-classes/` (actions, effects, facade, reducer if the slice tracks `busy`/`error` per action); test `live-classes.reducer.spec.ts`.

**Consumes:** Task 2 response. **Produces:** `ILiveClassReplay` (as above), `courseCategory?: string | null` and `courseTitle?: string | null` on `ILiveClass`, `getReplays()`, `LiveClassesFacade.loadReplays(): Observable<ILiveClassReplay[]>`.

- [ ] **Step 1:** Add a reducer spec for `loadReplays` / success / failure, matching how `loadManaged` is handled.
- [ ] **Step 2:** `npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/store/live-classes/*.spec.ts'` — expected: fail.
- [ ] **Step 3:** Implement, following the `loadManaged` path.
- [ ] **Step 4:** Rerun — expected: pass.

### Task 4: View-model

**Files:** create `src/app/pages/live-classes/live-classes.view-model.ts` and `.spec.ts`.

**Produces:**

```ts
pickFeatured(classes: ILiveClass[], now: number): { liveClass: ILiveClass; kind: 'live' | 'next' } | null
categoryPills(items: { courseCategory?: string | null }[]): string[]   // [] when fewer than 2
matchesFilter(item: { title: string; courseTitle?: string | null; courseCategory?: string | null }, hostName: string, search: string, category: string | null): boolean
weekDays(anchor: Date): Date[]                                          // 7 local days, Monday first
safeLink(url: string): string | null                                    // http/https only
buildIcs(classes: ILiveClass[], now: Date): string
```

- [ ] **Step 1:** Write specs:
  - `features the earliest live class`; `falls back to the next scheduled class as next`; `returns null when only ended classes exist`
  - `merges categories ignoring case and spaces`; `skips blank categories`; `hides pills below two`
  - `matches title, course or host, ignoring case`
  - `puts Sunday 13 Dec 2026 in the week starting Monday 7 Dec`
  - `rejects javascript: and relative links`
  - `escapes commas, semicolons and newlines`; `omits canceled and ended classes`; `defaults a missing end to one hour after start` (my call); `uses CRLF line endings`
- [ ] **Step 2:** `npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/pages/live-classes/*.spec.ts'` — expected: fail to compile.
- [ ] **Step 3:** Implement. A `live` status counts as live whatever the clock says.
- [ ] **Step 4:** Rerun — expected: pass.

### Task 5: Presentational components

**Files:** create `live-class-card/`, `week-calendar/` and `class-prep/` under `src/app/pages/live-classes/`, each with a component, template and spec.

**Produces:**

| Selector | Inputs | Outputs |
|---|---|---|
| `app-live-class-card` | `liveClass`, `hostName`, `isManager`, `busy`, `attendanceOpen`, `featured: 'live' \| 'next' \| null` | `statusChange: LiveClassStatus`, `attendanceToggle` |
| `app-week-calendar` | `classes: ILiveClass[]`, `replays: ILiveClassReplay[]`, `now: number` | none |
| `app-class-prep` | `liveClass: ILiveClass \| null`, `resources: ILiveClassResource[]` | none |

- [ ] **Step 1:** Specs: card shows Join only for `scheduled`/`live`, Start/End/Cancel/Attendance only for managers, "Live now" as text, no host line when `hostName` is empty. Calendar renders 7 buttons with full-date `aria-label`s and lists the selected day. Prep renders nothing with no resources and drops unsafe links.
- [ ] **Step 2:** Run the Task 4 command with `--include='src/app/pages/live-classes/**/*.spec.ts'` — expected: fail.
- [ ] **Step 3:** Implement. Move the existing action buttons and their behaviour into the card unchanged.
- [ ] **Step 4:** Rerun — expected: pass.

### Task 6: Assemble the page

**Files:** modify `live-classes.component.ts` and `.html`; create `live-classes.component.spec.ts`.

**Consumes:** Tasks 3–5, `CommonService.getCommonSearchText()`, `facade.loadResources` (existing).

- [ ] **Step 1:** Specs: shows the live card for a live class, "Next up" when none is live, the existing empty state with no classes or replays; hides replays when `loadReplays` errors while classes still show; keeps "Try again" when the class list errors; filters cards by search text and category pill.
- [ ] **Step 2:** Run the Task 5 command — expected: fail.
- [ ] **Step 3:** Layout as in the spec: header with live count and "Add to calendar" (Blob download, `live-classes.ics`), three stat tiles, pills, featured card, card grid, right column that stacks below on narrow screens. Host name comes from the existing `learnerName` lookup, returning `''` when there is no match. The Upcoming / Past / All filter and attendance table stay for managers. Replay cards link through `safeLink` with `target="_blank" rel="noopener noreferrer"`.
- [ ] **Step 4:** Rerun — expected: pass. Then `npx ng build` and `npx ng lint`.
- [ ] **Step 5:** Run the app and check the page as a student and as a teacher, at phone width and in light, dark and Sand themes.
