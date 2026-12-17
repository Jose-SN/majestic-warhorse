/**
 * Catalogue shown on the design tokens page. Names only: values are read from
 * the live CSS at runtime, so this file never drifts from the style files.
 * To change a value, edit the token in src/styles/_variables.scss (sizes,
 * radii, spacing, type) or src/styles/_themes.scss (colours), not here.
 */
export interface TokenRow {
  /** CSS custom property, e.g. `--ds-card-padding`. */
  readonly token: string;
  /** What it controls. */
  readonly role: string;
  /** Tailwind utility or class that consumes it, when there is one. */
  readonly usage?: string;
}

export interface TokenGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly rows: readonly TokenRow[];
}

export const TYPE_TOKENS: TokenGroup = {
  id: 'type',
  title: 'Typography',
  description:
    'Base size is the body text. Headings and the dashboard scale are measured from the same file.',
  rows: [
    { token: '--font-size-base', role: 'Base body text', usage: 'body' },
    { token: '--font-size-5xl', role: 'Display heading', usage: '.type-display' },
    { token: '--font-size-4xl', role: 'Heading 1', usage: 'h1' },
    { token: '--font-size-3xl', role: 'Heading 2', usage: 'h2' },
    { token: '--font-size-2xl', role: 'Heading 3', usage: 'h3' },
    { token: '--font-size-xl', role: 'Heading 4', usage: 'h4' },
    { token: '--font-size-lg', role: 'Heading 5 and 6', usage: 'h5, h6' },
    { token: '--ds-title-hero', role: 'Page greeting', usage: 'ds-hero-title' },
    { token: '--ds-title-page', role: 'Page title (h1)', usage: 'ds-page-title' },
    { token: '--ds-title-section', role: 'Section heading', usage: 'ds-section-title' },
    { token: '--ds-title-card-lg', role: 'Large card title', usage: 'ds-card-title-lg' },
    { token: '--ds-title-card', role: 'Card title', usage: 'ds-card-title' },
    { token: '--ds-title-sub', role: 'Sub-card title', usage: 'ds-sub-title' },
    { token: '--text-ui-2xs', role: 'Chips and captions', usage: 'text-ui-2xs' },
    { token: '--text-ui-sm', role: 'Secondary text', usage: 'text-ui-sm' },
    { token: '--text-ui-control', role: 'Buttons and pills', usage: 'text-ui-control' },
    { token: '--text-ui-base', role: 'Dashboard body', usage: 'text-ui-base' },
    { token: '--text-ui-card-title', role: 'List card titles', usage: 'text-ui-card-title' },
    { token: '--text-ui-md', role: 'Card titles', usage: 'text-ui-md' },
    { token: '--text-ui-section', role: 'Section headings', usage: 'text-ui-section' },
    { token: '--text-ui-title', role: 'Large card titles', usage: 'text-ui-title' },
    { token: '--text-ui-lg', role: 'Page subheadings', usage: 'text-ui-lg' },
    { token: '--text-ui-xl', role: 'Page greeting', usage: 'text-ui-xl' },
  ],
};

export const BUTTON_TOKENS: TokenGroup = {
  id: 'buttons',
  title: 'Buttons',
  description: 'Shape, size and tone are separate classes: ds-action + a size + a tone.',
  rows: [
    { token: '--ds-action-pad-y', role: 'Medium, vertical padding', usage: 'ds-action-md' },
    { token: '--ds-action-pad-x', role: 'Medium, horizontal padding', usage: 'ds-action-md' },
    { token: '--ds-action-font', role: 'Medium and join font size', usage: 'ds-action-md' },
    {
      token: '--ds-action-join-pad-x',
      role: 'Full-width join, horizontal padding',
      usage: 'ds-action-join',
    },
    { token: '--ds-action-sm-pad-y', role: 'Small, vertical padding', usage: 'ds-action-sm' },
    { token: '--ds-action-sm-pad-x', role: 'Small, horizontal padding', usage: 'ds-action-sm' },
    { token: '--ds-action-sm-font', role: 'Small font size', usage: 'ds-action-sm' },
    { token: '--ds-action-xs-pad-y', role: 'Extra small, vertical padding', usage: 'ds-action-xs' },
    {
      token: '--ds-action-xs-pad-x',
      role: 'Extra small, horizontal padding',
      usage: 'ds-action-xs',
    },
    { token: '--ds-action-xs-font', role: 'Extra small font size', usage: 'ds-action-xs' },
    { token: '--ds-pill-pad-y', role: 'Filter pill, vertical padding', usage: 'ds-pill' },
    { token: '--ds-pill-pad-x', role: 'Filter pill, horizontal padding', usage: 'ds-pill' },
    { token: '--ds-pill-font', role: 'Filter pill font size', usage: 'ds-pill' },
    { token: '--ds-icon-btn-size', role: 'Icon button', usage: 'ds-icon-btn' },
    { token: '--ds-icon-btn-lg-size', role: 'Large icon button', usage: 'ds-icon-btn-lg' },
    { token: '--ds-control-gap', role: 'Gap between icon and label', usage: 'ds-action' },
    { token: '--ds-control-icon-size', role: 'Icon inside a button', usage: 'ds-action' },
    { token: '--ds-btn-height', role: 'Tall legacy button height', usage: '.ds-btn-primary' },
  ],
};

export const CHIP_FORM_TOKENS: TokenGroup = {
  id: 'chips-forms',
  title: 'Chips and form fields',
  description:
    'Chips take a size class. Fields share one padding pair, with a compact variant for side panels.',
  rows: [
    { token: '--ds-chip-pad-y', role: 'Small chip, vertical padding', usage: 'ds-chip-sm' },
    { token: '--ds-chip-pad-x', role: 'Small chip, horizontal padding', usage: 'ds-chip-sm' },
    { token: '--ds-chip-font', role: 'Small chip font size', usage: 'ds-chip-sm' },
    { token: '--ds-chip-md-pad-y', role: 'Medium chip, vertical padding', usage: 'ds-chip-md' },
    { token: '--ds-chip-md-pad-x', role: 'Medium chip, horizontal padding', usage: 'ds-chip-md' },
    { token: '--ds-chip-md-font', role: 'Medium chip font size', usage: 'ds-chip-md' },
    { token: '--ds-chip-lg-pad-y', role: 'Large chip, vertical padding', usage: 'ds-chip-lg' },
    { token: '--ds-chip-lg-pad-x', role: 'Large chip, horizontal padding', usage: 'ds-chip-lg' },
    { token: '--ds-chip-lg-font', role: 'Large chip font size', usage: 'ds-chip-lg' },
    { token: '--ds-input-pad-y', role: 'Field, vertical padding', usage: 'ds-input' },
    { token: '--ds-input-pad-x', role: 'Field, horizontal padding', usage: 'ds-input' },
    { token: '--ds-input-sm-pad-y', role: 'Compact field, vertical padding', usage: 'ds-input-sm' },
    {
      token: '--ds-input-sm-pad-x',
      role: 'Compact field, horizontal padding',
      usage: 'ds-input-sm',
    },
    {
      token: '--ds-input-font-phone',
      role: 'Field text below 640px (stops iOS zoom)',
      usage: 'ds-input',
    },
    { token: '--ds-input-height', role: 'Tall legacy field height' },
  ],
};

export const CARD_TOKENS: TokenGroup = {
  id: 'cards',
  title: 'Cards and layout',
  description: 'Padding for each card kind, the gaps between them, and the page frame.',
  rows: [
    { token: '--ds-card-padding', role: 'Main card padding', usage: 'p-card, ds-card' },
    { token: '--ds-card-padding-lg', role: 'Main card padding, wide screens', usage: 'p-card-lg' },
    { token: '--ds-bento-padding', role: 'Compact bento card', usage: 'p-bento' },
    { token: '--ds-bento-sm-padding', role: 'List card', usage: 'p-bento-sm' },
    { token: '--ds-stat-padding', role: 'Stat tile', usage: 'p-stat' },
    { token: '--ds-tile-padding', role: 'Nested tile', usage: 'p-tile' },
    { token: '--ds-block', role: 'Stack gap inside a card', usage: 'gap-block, p-block' },
    { token: '--ds-gutter', role: 'Gap between main cards', usage: 'gap-gutter' },
    { token: '--ds-gutter-tile', role: 'Gap between nested tiles', usage: 'gap-gutter-tile' },
    { token: '--ds-page-padding', role: 'Page padding', usage: 'p-page, ds-page-frame' },
    { token: '--ds-page-padding-lg', role: 'Page padding, wide screens', usage: 'p-page-lg' },
    { token: '--ds-page-max', role: 'Page container width', usage: 'max-w-page-max' },
    { token: '--ds-sidebar', role: 'Sidebar width' },
    { token: '--ds-header', role: 'Header height' },
  ],
};

export const RADIUS_TOKENS: TokenGroup = {
  id: 'radius',
  title: 'Radius',
  description: 'Five roles plus the pill. Pick by what the surface is, not by the number.',
  rows: [
    { token: '--ds-radius-card', role: 'Main cards', usage: 'rounded-card' },
    {
      token: '--ds-radius-tile',
      role: 'Nested tiles, video frames, list cards',
      usage: 'rounded-tile',
    },
    { token: '--ds-radius-icon', role: 'Icon squares, thumbnails', usage: 'rounded-icon' },
    { token: '--ds-radius-md', role: 'Medium surfaces' },
    { token: '--ds-radius-nav', role: 'Navigation items' },
    { token: '--ds-radius-sm', role: 'Small surfaces' },
    { token: '--ds-radius-full', role: 'Buttons, chips, badges', usage: 'rounded-pill' },
  ],
};

export const SPACING_TOKENS: TokenGroup = {
  id: 'spacing',
  title: 'Spacing scale',
  description: 'Generic steps for gaps and margins that have no named role above.',
  rows: [
    { token: '--ds-space-1', role: 'Step 1' },
    { token: '--ds-space-2', role: 'Step 2' },
    { token: '--ds-space-3', role: 'Step 3' },
    { token: '--ds-space-4', role: 'Step 4' },
    { token: '--ds-space-5', role: 'Step 5' },
    { token: '--ds-space-6', role: 'Step 6' },
    { token: '--ds-space-7', role: 'Step 7' },
    { token: '--ds-space-8', role: 'Step 8' },
    { token: '--ds-space-9', role: 'Step 9' },
    { token: '--ds-space-10', role: 'Step 10' },
    { token: '--ds-space-11', role: 'Step 11' },
  ],
};

export const COLOR_TOKENS: TokenGroup = {
  id: 'colours',
  title: 'Core colours',
  description: 'Follow the active theme and the organization accent. Edit them in the theme files.',
  rows: [
    { token: '--ds-background', role: 'Page canvas', usage: 'bg-background' },
    { token: '--ds-surface', role: 'Cards', usage: 'bg-surface' },
    { token: '--ds-surface-alt', role: 'Tiles, secondary buttons', usage: 'bg-surface-alt' },
    { token: '--ds-border', role: 'Hairlines', usage: 'border-border' },
    { token: '--ds-primary', role: 'Accent', usage: 'bg-primary' },
    { token: '--ds-ink', role: 'Active pills, dark buttons', usage: 'bg-ink' },
    { token: '--ds-text', role: 'Primary text', usage: 'text-content' },
    { token: '--ds-text-muted', role: 'Secondary text', usage: 'text-content-muted' },
  ],
};

export const ALL_TOKEN_GROUPS: readonly TokenGroup[] = [
  TYPE_TOKENS,
  BUTTON_TOKENS,
  CHIP_FORM_TOKENS,
  CARD_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  COLOR_TOKENS,
];
