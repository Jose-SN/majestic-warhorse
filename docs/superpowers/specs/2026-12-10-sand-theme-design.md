# Sand theme: short design

## Intent

Add a fourth appearance option, "Sand", a warm light mode based on the reference dashboard. Light, Dark and Signature stay as they are.

## Goals

- Sand appears in the theme menu and survives a reload without flashing another theme.
- Warm page background, white cards, beige inner boxes, large corners, 24px spacing.
- Charcoal buttons and active tabs, yellow highlights, regardless of organisation brand colours.

## Not included

- The reference layout (icon rail, tile grid, calendar column).
- Replacing the organisation's logo or app name.

## Approaches

1. Sand as a variant of Light (chosen): `<html data-theme="light" data-skin="sand">`. Every existing light-mode fix applies, and Sand only overrides what differs.
2. A separate `data-theme="sand"`: cleaner naming, but each light-only selector would need Sand added, and any missed one shows dark-mode styling.

## Design

| Token | Value |
|---|---|
| `--ds-background` | `#F2EFEA` |
| `--ds-surface` | `#FFFFFF` |
| `--ds-surface-alt` | `#F4F2EE` |
| `--ds-border` | `#E9E5DE` |
| `--ds-text` / `--ds-text-muted` | `#22252B` / `#5F636B` |
| `--ds-primary`, primary button, link | `#22252B` with white label |
| `--ds-highlight` (new) | `#FFCB1F` |
| card / inner box radius | 24px / 16px (the current defaults) |
| card padding | 24px |

Yellow is only a fill behind charcoal, or an accent on charcoal. As text on white it is unreadable.

Highlights: active tab and active sidebar item (charcoal pill, yellow label or icon), count badges.

Cards lose their visible border and shadow. Inputs and inner boxes keep a faint edge so they stay findable.

## Changes

- `core/theme`: add the mode, its surface palette and menu option; set `data-skin`; apply charcoal in place of the brand accent.
- `index.html`: apply the skin before first paint.
- `styles/_themes.scss`: one `html[data-skin='sand']` block.
- Specs for the theme service.

## Left to the builder

Screens with hardcoded colours, radii or gaps are fixed only where Sand visibly breaks on the dashboard, courses and settings. Others get listed for later.
