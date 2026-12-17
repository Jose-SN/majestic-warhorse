# Styling

Tailwind v4 is available alongside the existing `--ds-*` design-system tokens and
Angular Material. Use Tailwind utilities for layout, spacing, and new chrome;
keep colours on the semantic tokens so the runtime theme and org branding keep
working.

## How it fits together

- `styles/_variables.scss`, `_design-system.scss` + `_themes.scss` define the
  `--ds-*` / `--mc-*` CSS variables. `BrandingService` repaints the accent at
  runtime per organization; `ThemeService` repaints surfaces per light/dark mode.
- `apps/web/src/tailwind.css` is the Tailwind v4 entry. It maps a semantic set onto the
  `--ds-*` variables with `@theme inline`, so utilities follow the live theme.
- Utilities are imported `important`. The global SCSS (element rules in
  `_reset.scss`, the light theme's `span, p, li { color: inherit }`) is unlayered
  and would otherwise beat every layered utility.
- `.postcssrc.json` runs `@tailwindcss/postcss` once on each global stylesheet
  entry from `angular.json` (including `apps/web/src/tailwind.css`). That entry plus this
  PostCSS config is the intended Tailwind v4 pipeline — not two separate passes.
- Preflight (Tailwind's base reset) is **not** imported. The app already has
  `styles/_reset.scss`, and a global reset would fight Angular Material.

### Build wiring (do not drop from PRs)

These files work together; a diff that only touches `angular.json` or
`.postcssrc.json` without `apps/web/src/tailwind.css` is incomplete.

| File | Role |
| ---- | ---- |
| `angular.json` → `projects.*.architect.build.options.styles` | Lists `styles/styles.scss` then `apps/web/src/tailwind.css` (same order on `test-build`). |
| `.postcssrc.json` | `{ "@tailwindcss/postcss": {} }` for the CLI PostCSS step. |
| `apps/web/src/tailwind.css` | `@import 'tailwindcss/utilities.css' layer(utilities) important;` and `@theme inline { … }` mapping `--color-*`, `--radius-*`, etc. to `--ds-*` tokens. |

The `important` import is required: see the header comment in `apps/web/src/tailwind.css`.
New semantic colours belong in `_design-system.scss` / `_themes.scss`, then map
them in `@theme inline` in `apps/web/src/tailwind.css`.

Because Tailwind v4 applies opacity with `color-mix`, modifiers like
`bg-primary/50` work against the full-value `--ds-*` variables. No channel-triplet
refactor is needed.

## Single source of truth

Sizes live in one place: `styles/_variables.scss`. Tailwind classes and the
`ds-*` controls only read those tokens, so changing a token changes every page
that uses the class. Colours follow the same rule in `_themes.scss`.

- Base font size is `--font-size-base` (14px). Body text uses it. The root
  `rem` stays at the browser default, so spacing in `rem` does not shrink with it.
- To see every token with its current value and a live preview, open
  `/design-tokens` (button, chip and field sizes, card padding, radius,
  spacing, heading and UI type scale, core colours). The page reads the live
  CSS, so it cannot drift from the styles. Add a token to
  `apps/web/src/app/pages/design-tokens/design-tokens.data.ts` when you create one.
- Every page starts with `ds-page-frame` (frame: width, gutter, padding). The dashboard
  shell adds no side padding, so the frame alone sets the gap from the sidebar and the
  right edge (`--ds-page-padding-lg` on desktop); the header strip uses the same inset.
  Do not wrap a page in its own `p-*` or `px-*` padding. Headings use one
  class per role: `ds-hero-title`, `ds-page-title` (h1), `ds-section-title`,
  `ds-card-title-lg`, `ds-card-title`, `ds-sub-title`. Their sizes are
  `--ds-title-*` in `_variables.scss`.
- Motion lives in one file, `apps/web/src/animations.css` (imported by `tailwind.css`). Use its classes
  (`ds-hover-scale` for cards that grow under a pointer) instead of writing a hover transition in a
  page. The duration, curve and hover scale are `--ds-anim`, `--ds-ease` and `--ds-hover-scale` in
  `_variables.scss` (separate from `--motion-*`, which the calm themes zero);
  add new shared animations to that file.
- Component SCSS uses the same tokens: `var(--text-ui-*)` for font size,
  `var(--ds-radius-*)` for radius, `var(--ds-space-*)` for padding, margin and gap,
  `var(--ds-on-accent)` for text on a coloured fill.
- In a component, reach for a token class before anything else: `ds-action` +
  size + tone for buttons, `ds-card` / `p-card` for cards, `rounded-card`,
  `rounded-tile`, `rounded-icon`, `rounded-pill` for radius, `gap-gutter`,
  `p-tile` and the other layout roles for spacing, `text-ui-*` for type.
- If a size you need has no token, add the token first (`_variables.scss`,
  then a utility in `tailwind.css` if it needs a class), then use the class.
  Do not write a one-off `px` or `rem` value in a component.
- A component with its own SCSS moves to these classes when you next edit it.
  Replace the hardcoded values you are already touching, keep the look
  identical, and leave the rest of the file alone.

## Where to change the design

| To change                          | Edit                                                            |
| ---------------------------------- | --------------------------------------------------------------- |
| Light / dark surfaces, ink, live   | `LIGHT_THEME_SURFACES` / `DARK_THEME_SURFACES` in `apps/web/src/app/core/theme/theme.defaults.ts` |
| Sand surfaces, ink, live           | `SAND_THEME_SURFACES` / `SAND_ACCENT` in `theme.defaults.ts`    |
| Sand gold, red variants, buttons   | `html[data-theme='light'][data-skin='sand']` block in `styles/_themes.scss` |
| Control sizes (buttons, pills, chips, icon buttons, fields) | `--ds-action-*`, `--ds-pill-*`, `--ds-chip-*`, `--ds-icon-btn-*`, `--ds-input-*` in `_variables.scss` |
| Default accent (cobalt)            | `DEFAULT_THEME_COLORS.primaryContainer` in `apps/web/src/app/core/branding/branding.defaults.ts` (orgs can override) |
| Base font size                     | `--font-size-base` in `_variables.scss`                         |
| Pre-boot colours, radii, fonts, spacing, type scale | `styles/_variables.scss` `:root`                |
| Button fills                       | `--ds-btn-primary-*` / `--ds-btn-secondary-*` in `_variables.scss` (per theme in `_themes.scss`) |
| Font files                         | Google Fonts links in `apps/web/src/index.html`                          |

The current system is "PetaxAI violet": canvas `#F7F7FB`, card `#FFFFFF`,
tile `#F6F8FB`, hairline `#ECEBF5`, ink `#0F172A`, muted `#475569`, accent
`#6B4EFF` (5.0:1 on white), live `#E11D48`. Depth comes from surface contrast plus a 1px border;
the light theme's card shadow is `none`.

The Sand skin is the "Warm Bento" palette from
`docs/petaxai-laerning 2.0/design/live class.html`: canvas `#F4F1EA`, card
`#FFFFFF`, tile `#F6F4EE`, border `#E7E3DA`, ink `#18191C`, muted `#52555C`,
gold `#F5C428` / soft `#FEF7DB`, red `#E11D48` / strong `#BE123C` / soft
`#FFE4E6`. Cards keep their 1px border.

## Semantic utilities

Colours (prefix with `bg-`, `text-`, or `border-`):

| Utility base    | Token                | Role                                         |
| --------------- | -------------------- | -------------------------------------------- |
| `background`    | `--ds-background`    | Page canvas                                  |
| `surface`       | `--ds-surface`       | Main cards                                   |
| `surface-alt`   | `--ds-surface-alt`   | Nested tiles, secondary buttons              |
| `primary`       | `--ds-primary`       | Accent: active day, icons, highlights        |
| `primary-soft`  | `--ds-primary-soft`  | Accent tint for tags                         |
| `ink`           | `--ds-ink`           | Active pills, selected filters, dark CTAs    |
| `on-ink`        | `--ds-on-ink`        | Text / icons on an `ink` fill                |
| `live`          | `--ds-live`          | Live badges, progress fills                  |
| `secondary`     | `--ds-secondary`     | Secondary accent                             |
| `border`        | `--ds-border`        | Hairline borders, progress tracks            |
| `border-strong` | `--ds-border-strong` | Emphasised borders                           |
| `content`       | `--ds-text`          | Primary text                                 |
| `content-muted` | `--ds-text-muted`    | Secondary text                               |
| `cat-blue`, `cat-violet`, `cat-amber`, `cat-orange`, `cat-green` | `--ds-cat-*` | Category colours: stat icons, topic bars, chart strokes |
| `cat-*-soft`    | `--ds-cat-*-soft`    | Icon-square and chip fill for the matching category colour |
| `badge`         | `--ds-badge`         | Count badges (sidebar, notification bell)    |
| `link`          | `--ds-link`          | Accent-coloured text and links (use instead of `text-primary`, which is under 4.5:1 on dark surfaces) |
| `cat-green-fg`, `cat-orange-fg` | `--ds-cat-*-fg` | Text in those colours (the base colours are for icons and fills; they fail 4.5:1 on white) |
| `on-ai`         | `--ds-ai-fg`         | Text on a `bg-ai` surface                    |
| `highlight`, `highlight-soft`, `on-highlight` | `--ds-highlight*` | Selected day, tags, icon accents on ink (gold in Sand) |
| `live-soft`, `live-strong`, `on-live` | `--ds-live-*` | Soft live pill (`bg-live-soft text-live-strong`), text on a `bg-live` chip |

Gradient surfaces: `bg-hero` (`--ds-hero-gradient`, dashboard hero card) and
`bg-ai` (`--ds-ai-gradient`, AI assistant card). Both have light, dark and
signature values in `_themes.scss`.

Radius:

| Utility         | Value  | Use                                              |
| --------------- | ------ | ------------------------------------------------ |
| `rounded-card`  | 24px   | Main bento cards (also `.ds-card`)               |
| `rounded-tile`  | 16px   | Nested tiles, video frames, stacked list cards   |
| `rounded-icon`  | 12px   | Icon squares, small thumbnails                   |
| `rounded-pill`  | 9999px | Nav rails, search, filter chips, badges, buttons |

Typography:

- `font-display` (Plus Jakarta Sans 600/700) for greetings and card headings.
  Global `h1`–`h5` already use it.
- `font-body` (Inter 400/500/600) is the default body and control font.
- `font-mono tabular-nums` (JetBrains Mono) for timers and inline numeric metrics.
- Type scale: `text-ui-2xs` (11px), `text-ui-sm` (12px), `text-ui-base` (14px),
  `text-ui-md` (16px), `text-ui-title` (18px), `text-ui-lg` (20px),
  `text-ui-xl` (24px), plus role sizes `text-ui-control` (13px, buttons and
  pills), `text-ui-card-title` (15px, list-card titles) and `text-ui-section`
  (17px, section headings). Greeting = `text-ui-xl font-bold tracking-tight`; card
  title = `text-ui-md`/`text-ui-title font-bold`; sub-card = `text-ui-base font-semibold`.

Layout:

| Utility                    | Value (mobile / ≥1024px) | Use                       |
| -------------------------- | ------------------------ | ------------------------- |
| `max-w-page-max`           | 1440px                   | Page container            |
| `p-page` / `p-page-lg`     | 16px / 24px              | Outer page padding        |
| `gap-gutter`               | 20px                     | Between main cards        |
| `gap-gutter-tile`          | 12px                     | Between nested tiles      |
| `gap-block` / `p-block`    | 16px                     | Inside a card (mockup gap-4) |
| `p-card` / `p-card-lg`     | 20px / 24px              | Main card padding (`.ds-card`) |
| `p-tile`                   | 12px / 16px              | Nested tile padding       |
| `p-bento`                  | 20px                     | Compact bento cards (featured, calendar, prep) |
| `p-bento-sm`               | 16px                     | List cards (session cards) |
| `p-stat`                   | 14px                     | Stat tiles                |

The older roles (`pl-inset`, `gap-cluster`, `px-cell-x`, `p-section`, `p-panel`)
still exist.

Buttons: `.ds-btn-primary` is an accent pill with white text in the light and
dark themes (gradient in the signature theme);
`.ds-btn-secondary` uses the tile fill with ink text. In Sand both are 40px with
13px text, the primary icon is gold, and the secondary has no border.

Controls (defined with `@utility` in `apps/web/src/tailwind.css`, so they beat the global
SCSS). Each control is shape + size + tone, and the three never set the same
property, so any combination works. Weight comes from `font-medium`,
`font-semibold` or `font-bold`.

| Control | Classes | Use |
| ------- | ------- | --- |
| Action button | `ds-action` + `ds-action-md` (10/20px, 13px), `-join` (10/16px, 13px), `-sm` (6/16px, 12px) or `-xs` (6/14px, 13px) + `ds-action-ink`, `-tile`, `-outline` or `-highlight` | Join live classroom, Start, Watch replay, Ask AI Guide |
| Filter pill | `ds-pill`, selected with `aria-pressed="true"` | Category filters |
| Chip | `ds-chip` + `ds-chip-sm` (2/10px, 11px), `-md` (4/12px, 12px) or `-lg` (6/14px, 12px) + `ds-chip-live`, `-live-soft`, `-tile`, `-surface`, `-highlight` or `-overlay` | Status, counts, tags |
| Icon button | `ds-icon-btn` (28px, outlined) or `ds-icon-btn-lg` (36px, tile) | Calendar arrows, card toolbars |
| Form field | `ds-input` (10/14px, 13px, 16px radius) or add `ds-input-sm` (8/12px, 12px, 12px radius) | Course upload fields; tile fill, ink focus outline |
| Segmented choice | `ds-segment` per option in a `grid grid-cols-2`, selected with `aria-pressed="true"` | Visibility, pricing |

```html
<button class="ds-action ds-action-sm ds-action-ink font-semibold">Join</button>
<span class="ds-chip ds-chip-sm ds-chip-live-soft font-semibold">Live</span>
```

Example:

```html
<section class="ds-card flex flex-col gap-gutter-tile">
  <h2 class="m-0 font-display text-ui-title font-bold">Today's plan</h2>
  <div class="rounded-tile bg-surface-alt p-tile">…</div>
</section>
```

## Responsive

Every screen works on phone, tablet and desktop. Build mobile-first: a utility
with no prefix is the phone layout, and the prefixes add to it.

| Prefix | From   | Device                      |
| ------ | ------ | --------------------------- |
| (none) | 0      | Phone, 375px and up         |
| `sm:`  | 640px  | Large phone, small tablet   |
| `md:`  | 768px  | Tablet portrait             |
| `lg:`  | 1024px | Tablet landscape, laptop    |
| `xl:`  | 1280px | Desktop                     |

Most pages today jump from `sm:` to `lg:`, so a tablet in portrait gets a
stretched phone layout. Give `md:` a real layout (two columns instead of one,
a compact sidebar) when the content has room for it.

`npm run e2e` (Playwright, see `e2e/responsive.spec.ts`) opens the main pages at
375px, 768px and 1280px with the APIs mocked, fails on sideways page scroll, and
saves screenshots to `e2e/screenshots/` so you can look at each layout. Add a
page to its list when you add a screen. First run on a machine:
`npx playwright install chromium`.

Checklist before you call a UI change done:

- Check 375px, 768px and 1280px (`npm run e2e`, or the browser device toolbar).
- Nothing scrolls sideways at the page level. Tables and wide content sit in
  `overflow-x-auto`.
- Containers use `w-full` and `max-w-*`, not fixed widths. Flex children that
  hold text have `min-w-0`.
- Touch targets are at least 44px (`ds-action-md` plus padding, or `min-h-11`).
  Icon buttons that are smaller get extra hit area.
- No action depends on hover.
- Full-height layouts use `dvh`, not `vh`.
- Dialogs, drawers and side panels become full-width sheets on phones.
- Form fields stack on phones and use 16px text there, so iOS does not zoom.
- New media queries in component SCSS use the breakpoints above. Prefer
  utilities.

## Rules

`npm run lint:styles` (stylelint) warns about hex colours, raw `px`/`rem` font sizes
and radii, and `text-transform: uppercase` in SCSS. It reports warnings only, so
existing files do not block a change. Do not add new ones; fix the ones in the
file you touch.

- Do not hard-code hex, gradients, glows, or px sizes in components. Gradients
  and extra colours are allowed only through named `--ds-*` tokens: define the
  value once per theme in `_themes.scss`, expose it in `tailwind.css` (`@theme
  inline` for colours, `@utility` for gradients), then use the utility.
- Add node_modules CSS through the `angular.json` `styles` array, not a `~` import
  inside SCSS. Tailwind's PostCSS pass does not resolve the webpack `~` prefix.
- Adopt per file as you touch it. Existing component SCSS keeps working; there is
  no bulk migration.
- Keep Angular Material for complex controls; style layout and spacing around it
  with utilities.

## Toasts (success, error, warning)

One channel for every message: inject `ActivityService` (`core/activity/`) and call `success`, `error`, `warn` or `notifyFailure(summary, thrownValue)`. `CommonService.openToaster` forwards to it. `<app-activity-toast-stack />` in `app.component.html` renders them: a bottom-right stack of up to several toasts (5s each) on tablet and desktop, one top banner (2s) at 767px and below. Colours come from `--ds-success`, `--ds-warning` and `--ds-error` through the `ds-toast-*` utilities, so all themes work without extra tokens. Do not add another toast library.
