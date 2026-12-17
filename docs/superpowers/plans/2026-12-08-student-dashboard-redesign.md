# Student dashboard redesign implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the learner home page (`/dashboard`), sidebar and top bar to match the PetaxAI Learning mockup, using only data the app already loads.

**Architecture:** New `--ds-*` tokens (violet accent, category colours, two gradients) in all three themes, exposed as Tailwind utilities. Pure view-model builders in `dashboard-overview.view-model.ts` feed a reworked learner template in the existing `dashboard-overview` component. Charts are inline SVG. The shell components are restyled in place; the live-classes slice gains an `upcoming` list for the sidebar badge.

**Tech Stack:** Angular 21 (NgModule bootstrap, standalone OnPush components, signals), NgRx with facades, Tailwind v4 + `--ds-*` tokens, Karma/Jasmine.

**Spec:** `docs/superpowers/specs/2026-12-08-student-dashboard-redesign-design.md`

## Global constraints

- Branch `feat/student-dashboard-redesign` off `chore/angular-18-to-21`. Commit per task; stage only files this plan touches (the tree has unrelated edits in `forgot-password.service.ts`, `login.service.ts`, `environment.prod.ts`).
- Colour, gradients and extra colours only through named `--ds-*` tokens. No hex in components.
- Data path: `component → facade → store → effect → *-api.service`. Components never inject `Store` or an api service.
- No chart library. No new backend endpoints. No fake numbers for real students: untracked tiles say "Not tracked yet".
- Sentence-case headings and labels; no `text-transform: uppercase`. Chip text "LIVE" and "QUIZ" is written in caps in the template, as in the mockup.
- WCAG 2.1 AA: accent text on white ≥ 4.5:1; icon-only buttons have `aria-label`; decorative SVG `aria-hidden="true"`; charts `role="img"` with `aria-label`; badges carry visually hidden text.
- Manager/teacher dashboard keeps its sections; it only picks up the tokens.
- Test command for a file: `npx ng test --include='<spec path>' --watch=false --browsers=ChromeHeadless`. Full suite: `npx ng test --watch=false --browsers=ChromeHeadless`.

## Review focus

1. **Brand-coloured orgs.** An org with its own `primaryContainer` must keep it; only the default changes. Covered by a spec in Task 2.
2. **Learner with zero courses / no history / no insights.** Every widget shows its empty state, no `NaN%`, no division by zero. Covered by specs in Tasks 3 and 5.
3. **Bad dates.** `enrolledAt`, `submittedAt`, `modification_date`, `scheduledStart` may be missing or unparseable; builders skip them rather than throwing. Covered in Task 3.
4. **Tampered `localStorage`** for the "More" group state (`'yes'`, `'{}'`): treated as closed. Covered in Task 6.
5. **`?q=` with whitespace or a very long string** on AI mode: trimmed, capped at 2000 chars, never auto-sent. Covered in Task 4.

---

### Task 1: Make `ng test` run

**Files:**
- Modify: `src/app/store/store-sanitizer.spec.ts` (TS2345 near line 33)
- Modify: `angular.json` (test target `styles` entry that points at the missing `src/styles.scss`)

Skip any step whose problem is already gone (check `scratchpad/dash-testcheck.txt` first).

- [ ] **Step 1:** Run `npx ng test --include='src/app/components/dashboard-overview/dashboard-overview.view-model.spec.ts' --watch=false --browsers=ChromeHeadless`. Expected now: build error (TS2345, "Can't resolve 'src/styles.scss'").
- [ ] **Step 2:** Fix the spec's argument type so it matches the sanitizer's signature (type the fixture, no `as any`). Point the test `styles` at the same entries the build target uses.
- [ ] **Step 3:** Re-run Step 1. Expected: specs execute, `Executed N of N SUCCESS`.
- [ ] **Step 4:** Run the full suite into `scratchpad/full-suite-baseline.txt`. Record the pass/fail count in the ledger as the baseline; pre-existing failures are listed by name, not fixed.
- [ ] **Step 5:** Commit `test: repair karma build on angular 21 branch`.

### Task 2: Design tokens

**Files:**
- Modify: `src/styles/_themes.scss` (light, dark, signature blocks)
- Modify: `src/tailwind.css` (`@theme inline` + `bg-hero` / `bg-ai` utilities)
- Modify: `src/app/core/branding/branding.defaults.ts` (`DEFAULT_THEME_COLORS.primaryContainer` → `#6B4EFF`)
- Modify: `src/app/core/theme/theme.defaults.ts` (light canvas → `#F7F7FB`, border → `#ECEBF5`)
- Modify: `STYLING.md`, `CLAUDE.md`
- Test: existing branding spec next to `branding.defaults.ts` (create `branding.service.spec.ts` case if none covers it)

**Interfaces:**
- Produces CSS custom properties: `--ds-hero-gradient`, `--ds-ai-gradient`, `--ds-cat-{blue,violet,amber,orange,green}`, `--ds-cat-{…}-soft`, `--ds-badge`.
- Produces Tailwind utilities: `bg-cat-*`, `bg-cat-*-soft`, `text-cat-*`, `stroke-cat-*`, `bg-badge`, `bg-hero`, `bg-ai`.

- [ ] **Step 1: Failing test.** `it('defaults the accent to violet')` → `expect(DEFAULT_THEME_COLORS.primaryContainer).toBe('#6B4EFF')`; `it('keeps an org brand colour over the default')` → apply branding with `primaryContainer: '#0F766E'`, expect the resolved `--ds-primary`-family value to be `#0F766E`.
- [ ] **Step 2:** Run the spec. Expected: first FAILS (`#2563EB`), second passes (guards behaviour).
- [ ] **Step 3:** Change the default; add the light token values from the spec table verbatim; dark and signature values per spec §1 (gradients `#231B45 → #18142C`, soft = `color-mix(in srgb, <base> 18%, <surface>)`, bases lightened until 4.5:1 on the dark surface). Wire utilities in `tailwind.css`.
- [ ] **Step 4:** Run the spec. Expected: PASS. `npm run build` succeeds.
- [ ] **Step 5:** Check contrast of `#6B4EFF` on `#FFFFFF` (≈ 5.0:1 expected); if under 4.5, darken the token and note it.
- [ ] **Step 6:** STYLING.md: add the tokens to its tables; replace the "no gradients" rule with "gradients and extra colours only through named `--ds-*` tokens". CLAUDE.md: same edit to the Styling paragraph (drop "one accent per screen" in favour of the token rule).
- [ ] **Step 7:** Commit `feat(theme): violet accent, category colours and gradient tokens`.

### Task 3: View-model builders

**Files:**
- Modify: `src/app/components/dashboard-overview/dashboard-overview.view-model.ts`
- Test: `src/app/components/dashboard-overview/dashboard-overview.view-model.spec.ts`

**Interfaces (produces):**
```ts
export interface DashboardStatTile {
  id: 'enrolled' | 'hours' | 'score' | 'streak';
  label: string;            // 'Enrolled courses' | 'Learning hours' | 'Avg. score' | 'Day streak'
  value: string | null;     // null → template shows "Not tracked yet"
  delta: { text: string; positive: boolean } | null;
  icon: string;             // material icon name
  color: 'blue' | 'violet' | 'amber' | 'orange';
}
export interface DashboardProgressPoint { dayLabel: string; percent: number }
export interface DashboardTopic { id: string; label: string; percent: number; color: 'violet' | 'blue' | 'green' }

export function buildLearnerStatTiles(history: ILearningHistory | null, now: number): DashboardStatTile[];
export function buildWeeklyProgress(statusList: ICourseStatus[], enrolled: ICourseList[], now: number): DashboardProgressPoint[];
export function buildTopicsToPractice(insights: IAiLearnerInsights | null): DashboardTopic[];
export function formatActivityTime(startsAt: string | null, endsAt: string | null, now: number): string;
```

- [ ] **Step 1: Failing tests** (one `describe` per function; fix `now` to `new Date(2026, 11, 8, 9, 0).getTime()`, a Tuesday):
  - `buildLearnerStatTiles`: two courses with `enrolledAt` in Dec 2026 and one in Nov → enrolled `value '3'`, `delta {text:'+2 this month', positive:true}`; zero this month → `delta null`. Hours and streak tiles: `value null`. Score: `stats.averageScorePercent 81.6` → `'82%'`; attempts averaging 80 in the last 30 days and 75 in days 31–60 → `delta {text:'+5%', positive:true}`; only one window has attempts → `delta null`; attempts with `scorePercent null` or bad `submittedAt` ignored. `history null` → enrolled `'0'`, score `'0%'`, no deltas.
  - `buildWeeklyProgress`: returns 7 points, labels `['Wed','Thu','Fri','Sat','Sun','Mon','Tue']` (ending today); one course with 4 lessons (one file each), statuses at 100% modified on Dec 3 and Dec 8 → `percent` 0 for Dec 2, 25 from Dec 3, 50 on Dec 8; status with `percentage 60` ignored; missing `modification_date` ignored; no lessons → every point 0.
  - `buildTopicsToPractice`: assessments with `latestPercent` 55, 40, null, 90, 70 → ids in order 40, 55, 70; colours `violet, blue, green`; `insights null` → `[]`.
  - `formatActivityTime`: today 19:00–20:00 → `'Today • 7:00 PM – 8:00 PM'`; tomorrow 10:00, no end → `'Tomorrow • 10:00 AM'`; Dec 12 → `'Sat, Dec 12 • …'`; `startsAt null` → `''`; unparseable → `''`.
- [ ] **Step 2:** Run the spec. Expected: FAIL (functions not exported).
- [ ] **Step 3:** Implement. Notes the tests don't fix:
  - Weekly progress counts lessons the same way `toCourseCard` counts chapters: a chapter is complete at day *d* when every `fileDetails` id has a status with `+percentage === 100` and `modification_date` ≤ end of *d* (local). Denominator = total chapters across `enrolled`.
  - Score delta compares mean `scorePercent` of attempts submitted in `[now-30d, now]` vs `[now-60d, now-30d)`, rounded; text `'+5%'` / `'-3%'`; `'0%'` counts as `positive: true`.
  - Time format via `toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'})` and `toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'})`.
- [ ] **Step 4:** Run the spec. Expected: PASS (all existing view-model specs still green).
- [ ] **Step 5:** Commit `feat(dashboard): stat tile, weekly progress and topic builders`.

### Task 4: AI mode reads `?q=`

**Files:**
- Modify: `src/app/pages/ai-mode/ai-mode.component.ts` (`ngOnInit`, sets existing `query` field)
- Create: `src/app/pages/ai-mode/ai-mode.component.spec.ts` if none exists; else add cases

**Interfaces:** Produces route contract `/ai-mode?q=<text>` used by Task 5.

- [ ] **Step 1: Failing tests:** with `ActivatedRoute` stub `queryParamMap` `{q:'  Explain gradient descent  '}` → after `ngOnInit`, `component.query === 'Explain gradient descent'` and the chat send method was not called (spy on `ChatFacade`); `q` of 2500 chars → `query.length === 2000`; no `q` → `query === ''`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Inject `ActivatedRoute` with `inject()`; read `snapshot.queryParamMap.get('q')`, trim, cap at 2000.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(ai-mode): pre-fill question from ?q=`.

### Task 5: Learner dashboard layout

**Files:**
- Modify: `src/app/components/dashboard-overview/dashboard-overview.component.ts`
- Modify: `src/app/components/dashboard-overview/dashboard-overview.component.html` (learner branch only)
- Modify: `src/app/components/dashboard-overview/data/dashboard-demo.data.ts`
- Test: `src/app/components/dashboard-overview/dashboard-overview.component.spec.ts`

**Interfaces:**
- Consumes: Task 3 builders and types; Task 4 `/ai-mode?q=`; Task 2 utilities.
- Produces on the component: `statTiles = computed<DashboardStatTile[]>`, `weeklyProgress = computed<DashboardProgressPoint[]>`, `topics = computed<DashboardTopic[]>`, `askAssistant(question: string): void` (navigates to `DASHBOARD_NAV_ROUTES.aiMode` with `{queryParams:{q}}`, ignores blank).

- [ ] **Step 1: Failing component tests** (learner role, facades stubbed as the existing spec does):
  - renders the hero greeting `'Good morning, Ada! 👋'` with `now` at 09:00 and first name Ada;
  - with no focus course the hero button text is `'Browse courses'` and links to `/courses`;
  - the Learning hours and Day streak tiles show `'Not tracked yet'`;
  - an empty learner (no courses, history, insights) shows `'Take an assessment to see which topics need practice.'` and `'No upcoming live classes or assessments.'` and no text matching `/NaN/`;
  - `askAssistant('  ')` does not navigate; `askAssistant('Explain x')` navigates with `q: 'Explain x'`;
  - the progress chart element has `role="img"` and an `aria-label` containing `'this week'`;
  - the old "Today's goal" panel and old metrics row are absent for learners (query by their existing test ids/classes);
  - manager role still renders its existing metrics row.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Build the template per spec §2: 12-column grid (`lg:grid-cols-12`, row 1 hero `lg:col-span-7` + tiles `lg:col-span-5` in a 2×2 / 4-across grid; row 2 spans 6/3/3; row 3 spans 4/4/4); tablet and phone collapse per spec. Hero streak chip omitted (no data); hero cap SVG drawn inline, `aria-hidden="true"`, `hidden md:block`. Upcoming rows use `formatActivityTime`. Plan stepper shows "~n min" only when a duration is known (none today, so omitted). Donut: `circle` with `stroke-dasharray` from overall %. Line chart: 7 points on a 0–100 viewBox, accent `polyline` + dots, last point labelled. Below the rows keep recommendations, My courses, Goals & achievements, Recent activity, swapping their hard-coded colours for tokens.
- [ ] **Step 4:** Demo data: add values so demo mode fills tiles, weekly progress, topics and upcoming times.
- [ ] **Step 5:** Run. Expected: PASS. Then the full suite; compare to the Task 1 baseline.
- [ ] **Step 6:** Commit `feat(dashboard): learner bento layout matching the PetaxAI mockup`.

### Task 6: Sidebar

**Files:**
- Modify: `src/app/store/live-classes/live-classes.state.ts`, `.reducer.ts`, `.selectors.ts`, `.facade.ts`
- Modify: `src/app/components/dashboard-sidepanel/dashboard-sidepanel.component.{ts,html,scss}`
- Test: `src/app/store/live-classes/live-classes.reducer.spec.ts` (create), `dashboard-sidepanel.component.spec.ts`

**Interfaces:**
- Produces: `LiveClassesState.upcoming: ILiveClass[] | null` (null = never loaded), set on `loadUpcomingSuccess`; `selectUpcomingLiveClasses`; `LiveClassesFacade.upcoming$: Observable<ILiveClass[] | null>`.
- Consumes: `isUpcomingLiveClass(liveClass, now)` from the view model.

- [ ] **Step 1: Failing tests:**
  - reducer: initial `upcoming` is `null`; after `loadUpcomingSuccess({classes:[a,b]})` it is `[a,b]`; other success actions leave it alone.
  - sidebar: main list labels in order `['Home','My courses','Live classes','AI study assistant','Learning insights','Certificates','Settings']` for a learner; for an organization role People, Reports, Assessments appear after Certificates; "More" is collapsed by default and holds `Library, Learning calendar, Pricing, How it works, Website, Leadership Dev., CPD`; toggling it writes `'open'`/`'closed'` to `localStorage['mw-sidebar-more']`; stored `'yes'` reads as closed; with 2 upcoming classes the badge shows `2` and has hidden text `'2 upcoming'`; with `upcoming$` emitting `null` the facade's `loadUpcoming` is called once.
- [ ] **Step 2:** Run both specs. Expected: FAIL.
- [ ] **Step 3:** Implement the slice changes, then the sidebar per spec §4 (brand block, active accent-soft pill, Upgrade to Pro card reworded, collapsed rail shows badge as dot with `aria-label`). Move the styles you touch from SCSS to Tailwind + tokens; delete SCSS rules that become unused.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(shell): student sidebar with More group and live class badge`.

### Task 7: Top bar and mobile nav

**Files:**
- Modify: `src/app/components/common-search-profile/common-search-profile.component.{html,scss,ts}`
- Modify: `src/app/pages/dashboard/dashboard.component.html` (mobile bottom nav classes only)
- Test: `common-search-profile.component.spec.ts`

- [ ] **Step 1: Failing tests:** search input placeholder is `'Search courses, lessons and topics…'`; a button with `aria-label="Help"` links to `DASHBOARD_NAV_ROUTES.howItWorks`; `app-notification-bell` is still rendered; the avatar button opens the existing user menu.
- [ ] **Step 2:** Run. Expected: FAIL on placeholder and Help.
- [ ] **Step 3:** Implement per spec §4 (pill search, `bg-badge` on the bell count, avatar + chevron). Mobile nav: swap colours for tokens, no structural change.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(shell): top bar restyle`.

### Task 8: Verify and document

- [ ] **Step 1:** `npm run build` → succeeds with no new warnings. `npm run lint` → no new errors in touched files.
- [ ] **Step 2:** Full suite → equal to or better than the Task 1 baseline.
- [ ] **Step 3:** `npm start`; check `/dashboard` as a learner in light, dark and signature at 375, 768, 1024, 1440 px: no overflow, focus rings visible, charts readable. Note anything off in the ledger.
- [ ] **Step 4:** Update `docs/frontend_architecture` dashboard notes (if a page covers the dashboard) with the new widgets and the "Not tracked yet" tiles; set its Last verified date to 2026-12-08.
- [ ] **Step 5:** Commit `docs: dashboard redesign notes`.
