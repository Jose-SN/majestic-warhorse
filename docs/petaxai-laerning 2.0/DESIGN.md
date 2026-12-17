# Design / UI guidelines

Entry point. The full design system (colour, tokens, typography, spacing, components, motion, accessibility) is owned by [`docs/design_v1/`](docs/design_v1/) — start at its `README.md`. Styling mechanics for this codebase are in [`STYLING.md`](STYLING.md). This file is the short version.

## Visual source of truth

- Design tokens are defined in `src/styles/` (`_design-system.scss`, `_themes.scss`, `_variables.scss`) as `--ds-*` / `--mc-*` / `--color-*` CSS variables. `docs/design_v1/` is the spec; the SCSS is the runtime.
- `BrandingService` repaints those variables per organization at runtime (app name, logo, favicon, theme colours), so the UI follows each org's branding.

## How to style

- **Tailwind v4 utilities** for layout, spacing, and new chrome; **`--ds-*` semantic tokens** for colour; **Angular Material** for complex controls. Tailwind is bridged to the tokens in `src/tailwind.css` (`@theme inline`), so utilities follow the live theme. Preflight is off to protect Material and the existing reset.
- No hardcoded hex, gradients, glows, or `text-transform: uppercase` on labels in components. Define a colour once in the token files, expose it via `@theme inline`, then use the utility.
- Sentence case for labels; one accent per screen. Full rules: [`.cursor/rules/styling-accessibility.mdc`](.cursor/rules/styling-accessibility.mdc).

## Components

Reuse Angular Material and existing shared components before adding a pattern. Component specs (buttons, cards, inputs, tables, dialogs, drawers, toasts, empty/error/loading states, etc.) are catalogued under [`docs/design_v1/`](docs/design_v1/) (`18`–`37`).

## Accessibility

Target WCAG 2.1 AA: icon-only buttons need an `aria-label`; decorative icons `aria-hidden="true"`; every `<img>` has `alt`; inputs have labels; dialogs trap and restore focus; visible focus rings in every theme; respect `prefers-reduced-motion`; contrast 4.5:1 normal / 3:1 large and UI. Detail: `docs/design_v1/44_ACCESSIBILITY_WCAG.md`, `45_KEYBOARD_NAVIGATION.md`, and [`.cursor/rules/styling-accessibility.mdc`](.cursor/rules/styling-accessibility.mdc).
