# Sand Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Sand" appearance option: warm light surfaces with charcoal and yellow.

**Architecture:** Sand renders as `data-theme="light" data-skin="sand"`, so light-mode CSS applies and Sand only overrides differences. `ThemeService` writes the inline tokens; one SCSS block handles the rest.

**Tech Stack:** Angular, SCSS, Karma/Jasmine.

**Spec:** `docs/superpowers/specs/2026-12-10-sand-theme-design.md`

## Global Constraints

- Light, Dark and Signature must look and behave as before.
- Yellow `#FFCB1F` is never text on a light surface.
- Charcoal replaces the organisation accent in Sand only; logo and app name stay.
- No commits unless the user asks.

## Review Focus

- Switching from Sand to another theme leaves no `data-skin` or charcoal accent behind.
- A branding update while Sand is active must not restore the organisation accent.
- Reload with Sand stored paints Sand first.
- Unknown stored value falls back to Light.

### Task 1: Sand mode in the theme core

**Files:** Modify `src/app/core/theme/{theme.model,theme.defaults,theme.service}.ts`, `src/index.html`. Create `src/app/core/theme/theme.service.spec.ts`.

**Interfaces:** `AppThemeMode` gains `'sand'`; `SAND_THEME_SURFACES: ThemeSurfacePalette`; `SAND_ACCENT = '#22252B'`.

- [ ] Write specs: sand sets `data-theme=light`, `data-skin=sand`, `--ds-primary=#22252B`, `--ds-background=#F2EFEA`; switching to light removes `data-skin` and restores the brand accent; a `branding$` emission keeps charcoal; stored `sand` is read; stored `neon` gives `light`.
- [ ] Run `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/core/theme/*.spec.ts`; expect failure.
- [ ] Implement, including the pre-paint script.
- [ ] Run the specs; expect pass.

### Task 2: Sand styles

**Files:** Modify `src/styles/_themes.scss`.

- [ ] Add `html[data-theme='light'][data-skin='sand']`: `--ds-highlight`, `--ds-link`, `--ds-primary-soft`, `--ds-card-padding: 24px`; borderless cards; active nav and tabs as charcoal pill with yellow label; yellow badges with charcoal text.
- [ ] Run `npm run build`; expect success.
