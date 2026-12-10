# Styling

Tailwind v4 is available alongside the existing `--ds-*` design-system tokens and
Angular Material. Use Tailwind utilities for layout, spacing, and new chrome;
keep colours on the semantic tokens so the runtime theme and org branding keep
working.

## How it fits together

- `src/styles/_variables.scss`, `_design-system.scss` + `_themes.scss` define the
  `--ds-*` / `--mc-*` CSS variables. `BrandingService` repaints the accent at
  runtime per organization; `ThemeService` repaints surfaces per light/dark mode.
- `src/tailwind.css` is the Tailwind v4 entry. It maps a semantic set onto the
  `--ds-*` variables with `@theme inline`, so utilities follow the live theme.
- Utilities are imported `important`. The global SCSS (element rules in
  `_reset.scss`, the light theme's `span, p, li { color: inherit }`) is unlayered
  and would otherwise beat every layered utility.
- `.postcssrc.json` runs `@tailwindcss/postcss` over the stylesheets.
- Preflight (Tailwind's base reset) is **not** imported. The app already has
  `src/styles/_reset.scss`, and a global reset would fight Angular Material.

Because Tailwind v4 applies opacity with `color-mix`, modifiers like
`bg-primary/50` work against the full-value `--ds-*` variables. No channel-triplet
refactor is needed.

## Where to change the design

| To change                          | Edit                                                            |
| ---------------------------------- | --------------------------------------------------------------- |
| Light / dark surfaces, ink, live   | `LIGHT_THEME_SURFACES` / `DARK_THEME_SURFACES` in `src/app/core/theme/theme.defaults.ts` |
| Default accent (cobalt)            | `DEFAULT_THEME_COLORS.primaryContainer` in `src/app/core/branding/branding.defaults.ts` (orgs can override) |
| Pre-boot colours, radii, fonts, spacing, type scale | `src/styles/_variables.scss` `:root`                |
| Button fills                       | `--ds-btn-primary-*` / `--ds-btn-secondary-*` in `_variables.scss` (per theme in `_themes.scss`) |
| Font files                         | Google Fonts links in `src/index.html`                          |

The current system is "PetaxAI violet": canvas `#F7F7FB`, card `#FFFFFF`,
tile `#F6F8FB`, hairline `#ECEBF5`, ink `#0F172A`, muted `#475569`, accent
`#6B4EFF` (5.0:1 on white), live `#E11D48`. Depth comes from surface contrast plus a 1px border;
the light theme's card shadow is `none`.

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
  `text-ui-xl` (24px). Greeting = `text-ui-xl font-bold tracking-tight`; card
  title = `text-ui-md`/`text-ui-title font-bold`; sub-card = `text-ui-base font-semibold`.

Layout:

| Utility                    | Value (mobile / ≥1024px) | Use                       |
| -------------------------- | ------------------------ | ------------------------- |
| `max-w-page-max`           | 1440px                   | Page container            |
| `p-page` / `px-page`       | 16px / 24px              | Outer page padding        |
| `gap-gutter`               | 20px                     | Between main cards        |
| `gap-gutter-tile`          | 12px                     | Between nested tiles      |
| `p-card`                   | 20px / 24px              | Main card padding (`.ds-card`) |
| `p-tile`                   | 12px / 16px              | Nested tile padding       |

The older roles (`pl-inset`, `gap-cluster`, `px-cell-x`, `p-section`, `p-panel`)
still exist.

Buttons: `.ds-btn-primary` is an accent pill with white text in the light and
dark themes (gradient in the signature theme);
`.ds-btn-secondary` uses the tile fill with ink text.

Example:

```html
<section class="ds-card flex flex-col gap-gutter-tile">
  <h2 class="m-0 font-display text-ui-title font-bold">Today's plan</h2>
  <div class="rounded-tile bg-surface-alt p-tile">…</div>
</section>
```

## Rules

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
