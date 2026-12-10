# Student dashboard redesign: design

**Date:** 2026-12-08
**Status:** awaiting approval
**Repo:** `majestic-warhorse` (Angular frontend). Branch `feat/student-dashboard-redesign` off `chore/angular-18-to-21`.
**Reference:** the PetaxAI Learning mockup supplied in conversation on 2026-12-08 (light theme, desktop).
**Follow-up project (separate design):** learning-activity tracking for *Learning hours* and *Day streak*.

## Intent

Make the student home page and the app shell look like the supplied mockup:
violet accent, soft gradient hero and AI cards, colour-coded stat icons, a
three-row bento of learning widgets, and a short student sidebar. The product
owner chose to match the mockup exactly, including gradients and multicolour
icons, and to restyle the shell as well as the page.

## Goals

- Student dashboard (`/dashboard`, learner roles) matches the mockup's layout and look on desktop and stays usable on tablet and phone.
- Sidebar and top bar match the mockup for every role.
- Every number on the page is the student's real data. Tiles whose data isn't tracked yet say so ("Not tracked yet") instead of showing a made-up value.
- Light, dark and signature themes all render correctly with the new tokens.

## Non-goals

- Tracking learning time and daily streaks (follow-up project; see the end of this doc).
- Changing the manager/teacher dashboard layout. It picks up the new tokens but keeps its sections.
- New backend endpoints. Everything here uses data the app already loads.
- A 3D illustration. A flat SVG stands in for the mockup's 3D graduation cap.

## Anti-goals

- Fake or demo numbers shown to real students.
- Removing a page from the nav entirely. Items the mockup drops move under "More".
- Hardcoded hex values or gradients inside components. Colour lives in tokens.
- Breaking keyboard access, focus rings or contrast (WCAG 2.1 AA) to match the look.

## Constraints

- `STYLING.md` and `CLAUDE.md` currently forbid gradients and ask for one accent per screen. This project changes that rule to: **gradients and extra colours only through named `--ds-*` tokens**. Both docs are updated in this project.
- The accent is set at runtime by `BrandingService`. The default lives in `DEFAULT_THEME_COLORS.primaryContainer` (`src/app/core/branding/branding.defaults.ts`, today `#2563EB`). Changing the default turns the whole app violet. Orgs with their own brand colour keep it.
- No chart library is installed; none is added.
- Data path stays `component → facade → store → effect → api`.

## Approaches

Chosen by the product owner in conversation:

- **Colours:** match the mockup exactly (picked) over "violet accent, flat tints" or "keep blue, copy layout only".
- **Untracked metrics:** add real tracking (picked) over "show only what's computable" or "demo values". Tracking is a separate follow-up project. Until it lands those tiles show "Not tracked yet".
- **Scope:** page content plus shell (picked) over content only.
- **Sidebar:** mockup's 7 items plus a collapsible "More" group (picked) over hiding the extra items or keeping all items in one list.
- **Learning time** (for the follow-up): video watch time only.
- **Hero image:** flat SVG drawn in the accent palette.

Builder's calls (one sensible way, stated in conversation):

- **Charts as inline SVG.** Two simple charts (donut, 7-point line) don't justify adding Chart.js or similar (~200 KB). Considered and rejected: `ng2-charts`/Chart.js, ApexCharts.
- **Rework `dashboard-overview` in place.** It already loads courses, enrolments, learning history, live classes and AI insights. A new component would duplicate that plumbing.
- **Restyle the existing shell components** (`dashboard-sidepanel`, `common-search-profile`) rather than replacing them, moving touched styles from SCSS to Tailwind and tokens per the incremental-migration rule.

## Design

### 1. Tokens

Light-theme starting values are eyeballed from the mockup; tune against it.

| Token | Light | Use |
|---|---|---|
| Accent (`primaryContainer` default) | `#6B4EFF` | Buttons, active nav, links, chart line |
| `--ds-background` (canvas) | `#F7F7FB` | Page canvas |
| `--ds-border` | `#ECEBF5` | Card hairlines |
| `--ds-hero-gradient` | `linear-gradient(100deg, #ECE6FF 0%, #F3EFFF 55%, #FBFAFF 100%)` | Hero card |
| `--ds-ai-gradient` | `linear-gradient(135deg, #E9E3FF 0%, #F6F3FF 100%)` | AI assistant card header |
| `--ds-cat-blue` / `-soft` | `#3B82F6` / `#E8F0FF` | Enrolled tile icon, topic bar |
| `--ds-cat-violet` / `-soft` | `#7C5CFF` / `#EFEAFF` | Hours tile icon, topic bar |
| `--ds-cat-amber` / `-soft` | `#F5A524` / `#FFF4DB` | Score tile icon, topic dot |
| `--ds-cat-orange` / `-soft` | `#F97316` / `#FFEDE3` | Streak tile icon, streak chip |
| `--ds-cat-green` / `-soft` | `#10B981` / `#DCFCE7` | Donut, positive deltas, QUIZ tag, done check |
| `--ds-badge` | `#EF4444` | Count badges (sidebar Live Classes, bell) |

- **Dark theme:** same token names. Gradients become deep violet tints (around `#231B45 → #18142C`). `-soft` colours become 18% mixes of the base colour into the dark surface. Base colours are lightened as needed for 4.5:1 text contrast.
- **Signature theme:** keeps its own gradient CTAs. The new tokens get values that sit on its dark surfaces (same approach as dark).
- **Tailwind:** expose the colours through `@theme inline` in `src/tailwind.css` (`bg-cat-blue`, `bg-cat-blue-soft`, `text-cat-green`, `bg-badge`, …). Expose the two gradients as `bg-hero` and `bg-ai` utilities defined in `tailwind.css`.
- **Docs:** `STYLING.md` gets the new tokens in its tables and the revised gradient rule. `CLAUDE.md`'s "no gradients / one accent per screen" line is updated to match.

### 2. Dashboard page (learner view)

Desktop (≥1024px) is three rows on a 12-column grid. Widths are approximate; tune against the mockup.

```
Row 1  [ Hero ≈7 cols                    ][ Enrolled ][ Hours ][ Score ][ Streak ]  (≈5 cols)
Row 2  [ Continue learning ≈6 ][ Upcoming activities ≈3 ][ AI study assistant ≈3 ]
Row 3  [ Your learning progress ≈4 ][ Topics you need to practise ≈4 ][ Personal learning plan ≈4 ]
```

Tablet (768–1023px): hero full width, stat tiles 4 across (2×2 if cramped), Continue learning full width, then Upcoming + AI side by side, then Progress full width, then Topics + Plan side by side. Phone (<768px): one column, stat tiles 2×2.

Headings keep the project's **sentence case** ("Continue learning", not "Continue Learning").

**Hero** (`bg-hero`)
- "Good morning, {firstName}! 👋". The greeting word follows the existing `greetingFor()`.
- "Let's keep your learning journey on track."
- Streak chip with a flame icon ("{n} day streak"). Hidden until streak data exists (follow-up project).
- "Continue learning →" primary button to the focus course (`pickFocusCourse`). With no focus course: "Browse courses" to `/courses`.
- Flat SVG graduation cap on books, accent palette, decorative (`aria-hidden="true"`), hidden below `md`.

**Stat tiles** (white cards, icon in a `-soft` rounded square)

| Tile | Value | Sub-line | Source |
|---|---|---|---|
| Enrolled courses | count | "+{n} this month" (green) when n > 0 | `learning-history` `courses[].enrolledAt` in the current calendar month |
| Learning hours | "Not tracked yet" | n/a | follow-up project |
| Avg. score | `stats.averageScorePercent`% | "±{d}%" vs the previous 30 days, only when both windows have submitted attempts | `learning-history` `assessments[]` (`scorePercent`, `submittedAt`) |
| Day streak | "Not tracked yet" | "Keep it up!" once tracked | follow-up project |

**Continue learning**
- Left: featured card for the focus course: thumbnail, "In progress" tag (`bg-cat-green-soft text-cat-green`), title, "Lesson {min(completed+1, total)} of {total} • {percent}% complete", "Continue →" button, accent progress bar.
- Right: up to 3 other in-progress courses from `continueLearningCourses()`, each a row with thumbnail, title, "{percent}% complete" and a chevron link.
- "View all →" to `/courses`. Empty state: existing "not enrolled" copy plus "Browse courses".

**Upcoming activities**
- Up to 3 items from `view().upcoming`. Each row: kind icon, tag chip ("LIVE" accent-soft for live classes, "QUIZ" green-soft for assessments), title, "{Today|Tomorrow|EEE, MMM d} • {h:mm a}[ – {end}]".
- Action button uses the item's existing `actionLabel` and `route`: filled accent when `isLive`, outline otherwise.
- "View all →" to `/live-classes`. Empty state: "No upcoming live classes or assessments."

**AI study assistant** (`bg-ai` header area)
- Title with sparkle icon, sub-line "Ask anything about your course".
- Text input (placeholder "Explain gradient descent in simple terms…") and a round accent send button (`aria-label="Ask the AI study assistant"`). Submitting navigates to the AI mode route with the question as `?q=`.
- "Popular actions": a chip "Generate practice questions" that navigates to AI mode with that request.
- **AI mode change:** the AI mode page reads `q` on load and pre-fills (does not auto-send) its question box. Small change in `src/app/pages/ai-mode/`.

**Your learning progress**
- Donut (SVG, `text-cat-green` stroke on a `border`-coloured track) with "{overall}%" and "Overall progress". Value is the existing overall-progress metric.
- Line chart (SVG, accent stroke and dots, y-axis 0–100%, x-axis Mon–Sun for the 7 days ending today, local time). Each point is the student's cumulative overall progress at the end of that day: lessons with status `percentage === 100` and `modification_date` ≤ end of day, divided by total lessons across enrolled courses. The last point shows a value label. This is an approximation: a later re-watch can move a lesson's `modification_date`.
- "View insights →" to the Learning insights page (`/learning-history`).
- Chart has `role="img"` and an `aria-label` summarising the week ("Overall progress rose from 70% to 78% this week").

**Topics you need to practise**
- Up to 3 assessments from the focus course's AI insights (`measured.assessments`), lowest `latestPercent` first, skipping any never attempted. Row: coloured dot, assessment title, horizontal bar (cycling `cat-violet`, `cat-blue`, `cat-green`), "{percent}%".
- "View details →" to the focus course's details page. Empty state: "Take an assessment to see which topics need practice."

**Personal learning plan**
- The existing `view().plan` steps as a vertical stepper: open circle per step, `cat-green` check for steps already complete, title, and "~{n} min" only when the lesson's video length is known.
- "View plan →" to the focus course. Empty state: existing "Nothing planned yet" copy.

**Below the three rows** (kept, restyled with the new tokens; nothing removed): AI-personalised recommendations, My courses with status filters, Goals & achievements, Recent activity.

**Removed from the learner view**, because the new rows replace them: the "Today's goal" side panel (now the hero button and Continue learning), the old overview metrics row (now the stat tiles), and the separate "AI learning insights" card (now Topics + AI assistant).

**Demo mode:** `data/dashboard-demo.data.ts` gains values for the new fields so demo mode fills every widget.

### 3. View-model additions (`dashboard-overview.view-model.ts`)

Pure functions with Jasmine specs next to the existing ones:

- `buildLearnerStatTiles(history, now)` → the four tiles above (`value: string | null` where `null` means "Not tracked yet", optional `delta: { text, positive }`).
- `buildWeeklyProgress(statusList, enrolledCourses, now)` → 7 points `{ dayLabel, percent }`.
- `buildTopicsToPractice(insights)` → up to 3 `{ id, label, percent, colorToken }`.
- `formatActivityTime(startsAt, endsAt, now)` → "Today • 7:00 PM – 8:00 PM" style strings.

### 4. Shell

**Sidebar** (`src/app/components/dashboard-sidepanel/`)
- Brand block: org logo and app name from `BrandingService`.
- Main list, in this order: Home (`/dashboard`), My courses (`/courses`), Live classes (`/live-classes`) with a red count badge for upcoming live classes, AI study assistant (AI mode), Learning insights (`/learning-history`), Certificates, Settings.
- "More" collapsible group (closed by default, state remembered in `localStorage` after validation) holding: Library, Learning calendar, Pricing, How it works, Website, Leadership Dev., CPD. Switch Organization stays in the user menu, where it already exists.
- Staff-only items (People, Reports, Assessments) stay visible for organization/teacher roles, placed after Certificates.
- Active item: accent-soft pill, accent icon and text. Hover: surface-alt.
- Upgrade to Pro card at the bottom (existing `sidebar-upgrade-pro`): rocket icon, "Upgrade to Pro", "Get more AI features and personalised learning.", accent button to Pricing.
- Collapsed rail mode keeps working (icons only, badge as a dot, tooltips via `aria-label`).
- Badge count reads the live-classes slice through `LiveClassesFacade`. The sidebar triggers the same `loadUpcoming` the dashboard uses when the slice is empty (matches the existing dashboard pattern). The badge has screen-reader text ("2 upcoming").

**Top bar** (`src/app/components/common-search-profile/`)
- Wide pill search field, placeholder "Search courses, lessons and topics…" (same behaviour as today).
- Notification bell (existing `app-notification-bell`) with a `bg-badge` count.
- Help icon button (`aria-label="Help"`) linking to How it works.
- Avatar with a chevron opening the existing user menu.

**Mobile bottom nav** (`dashboard.component.html`): keeps its items. Restyled with the new tokens only.

### 5. Accessibility

- Accent `#6B4EFF` on white must reach 4.5:1 for button text and links. If tuning drops it below, darken the token rather than the component.
- Category colours are decorative where they sit next to text. Bars and donut carry text values.
- Count badges have visually-hidden text. Icon-only buttons have `aria-label`.
- Focus rings visible in all three themes.

### 6. Testing

- Jasmine specs for each new view-model function (§3) and the AI mode `q` pre-fill.
- Component spec updates for the dashboard's learner layout (widgets render, "Not tracked yet" shows, empty states).
- **Test build:** `ng test` was broken on `chore/angular-18-to-21` on 2026-12-08 (a TS2345 error in `src/app/store/store-sanitizer.spec.ts` and a missing `src/styles.scss` in the test config). The first plan task checks this and, if still broken, fixes those two problems so this project can be test-driven. Both fixes are outside the dashboard but small.
- `npm run build` and `ng lint` clean. Manual check in light, dark and signature themes at 375px, 768px, 1024px and 1440px.

## What's left to the builder

- Exact pixel tuning of widths, spacing and colours against the mockup.
- The SVG cap illustration's drawing.
- Copy for empty states not listed above, in the project's tone.

## Follow-up project: learning-activity tracking (separate design)

Decided so far: learning time = **video watch time only** (seconds the lesson video is actually playing). Proposed and not objected to: a streak day counts when the student has ≥1 minute of video time, completes a lesson, or attempts an assessment, in the student's local time zone. Needs a Logic API table and endpoints plus a player heartbeat. It will fill the Learning hours tile (with a week-over-week delta), the Day streak tile and the hero streak chip.
