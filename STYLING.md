# Styling

Tailwind v4 is available alongside the existing `--ds-*` design-system tokens and
Angular Material. Use Tailwind utilities for layout, spacing, and new chrome;
keep colours on the semantic tokens so the runtime theme and org branding keep
working.

## How it fits together

- `src/styles/_design-system.scss` + `_themes.scss` define the `--ds-*` / `--mc-*`
  CSS variables. `BrandingService` repaints them at runtime per organization.
- `src/tailwind.css` is the Tailwind v4 entry. It maps a semantic colour set onto
  the `--ds-*` variables with `@theme inline`, so utilities follow the live theme.
- `.postcssrc.json` runs `@tailwindcss/postcss` over the stylesheets.
- Preflight (Tailwind's base reset) is **not** imported. The app already has
  `src/styles/_reset.scss`, and a global reset would fight Angular Material.

Because Tailwind v4 applies opacity with `color-mix`, modifiers like
`bg-primary/50` work against the full-value `--ds-*` variables. No channel-triplet
refactor is needed.

## Type scale and spacing roles

The dashboard UI scale and named spacing roles from the shared reference system
are defined in `src/styles/_variables.scss` and exposed as Tailwind utilities in
`src/tailwind.css`:

- Type: `text-ui-2xs` (11px), `text-ui-sm` (12px), `text-ui-base` (14px),
  `text-ui-md` (16px), `text-ui-lg` (20px). Prefer these over raw `text-sm`/px
  literals on dashboard surfaces.
- Spacing: `pl-inset`/`gap-cluster`/`px-cell-x`/`p-section`/`p-panel` (and the
  rest of the `inset`/`cluster`/`cell-x`/`section`/`panel` roles).

The UI font is **DM Sans** (`--font-family` / `$font-family-primary`), loaded in
`src/index.html`. The palette is a neutral-slate system; the app boots in the
light theme (`ThemeService` / `theme.defaults.ts`).

## Semantic utilities

Mapped in `src/tailwind.css` (prefix with `bg-`, `text-`, or `border-`):

| Utility base    | Token              | Role                          |
| --------------- | ------------------ | ----------------------------- |
| `background`    | `--ds-background`  | Page background               |
| `surface`       | `--ds-surface`     | Cards, panels                 |
| `surface-alt`   | `--ds-surface-alt` | Raised / alternate surface    |
| `primary`       | `--ds-primary`     | Primary accent                |
| `secondary`     | `--ds-secondary`   | Secondary accent              |
| `border`        | `--ds-border`      | Dividers, borders             |
| `border-strong` | `--ds-border-strong` | Emphasised borders          |
| `content`       | `--ds-text`        | Primary text                  |
| `content-muted` | `--ds-text-muted`  | Secondary text                |
| `rounded-card`  | `--ds-radius-card` | Card corner radius            |

Example:

```html
<section class="bg-surface text-content rounded-card p-4">...</section>
```

## Rules

- Do not hard-code hex, gradients, or glows in components (existing project rule).
  Define a colour once in `_design-system.scss` / `_themes.scss`, expose it in
  `tailwind.css` via `@theme inline`, then use the utility.
- Add node_modules CSS through the `angular.json` `styles` array, not a `~` import
  inside SCSS. Tailwind's PostCSS pass does not resolve the webpack `~` prefix.
- Adopt per file as you touch it. Existing component SCSS keeps working; there is
  no bulk migration.
- Keep Angular Material for complex controls; style layout and spacing around it
  with utilities.
