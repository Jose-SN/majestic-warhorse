import { ThemeOption, ThemeSurfacePalette, AppThemeMode } from './theme.model';

/** Navy dark (PetaxAI mockup) — surfaces only; brand accent stays from BrandingService. */
export const DARK_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#0B0E1A',
  surface: '#141827',
  surfaceContainer: '#1C2133',
  onSurface: '#F1F3FA',
  onSurfaceVariant: '#9AA3B8',
  outline: '#262C40',
  ink: '#F1F3FA',
  onInk: '#0B0E1A',
  live: '#FB7185',
  shadowCard: '0 4px 16px rgba(0, 0, 0, 0.35)',
};

/**
 * Light — PetaxAI violet. Edit here to retheme the app; the accent
 * (#6B4EFF) comes from `DEFAULT_THEME_COLORS.primaryContainer` so org branding
 * can still override it.
 */
export const LIGHT_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#E8E8E8',
  surface: '#FFFFFF',
  surfaceContainer: '#EEF2F6',
  onSurface: '#0F172A',
  onSurfaceVariant: '#475569',
  outline: '#DEE4EB',
  ink: '#0F172A',
  onInk: '#FFFFFF',
  live: '#E11D48',
  shadowCard: '0 2px 10px rgba(15, 23, 42, 0.08)',
};

/** Sand uses this in place of the organisation accent (the mockup's ink). */
export const SAND_ACCENT = '#18191C';

/**
 * Sand: warm light surfaces, rendered as a skin on top of the light theme.
 * Values are the "Warm Bento" mockup palette
 * (docs/petaxai-laerning 2.0/design/live class.html): canvas, card, tile, ink,
 * ink-muted, border-soft, accent-red. Gold and the red variants live in the
 * Sand block of src/styles/_themes.scss.
 */
export const SAND_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#F4F1EA',
  surface: '#FFFFFF',
  surfaceContainer: '#F6F4EE',
  onSurface: '#18191C',
  onSurfaceVariant: '#52555C',
  outline: '#E7E3DA',
  ink: '#18191C',
  onInk: '#FFFFFF',
  live: '#E11D48',
  shadowCard: 'none',
};

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    label: 'Dark',
    description: 'Neutral dark',
    icon: 'dark_mode',
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Bright surfaces',
    icon: 'light_mode',
  },
  {
    id: 'sand',
    label: 'Sand',
    description: 'Warm light',
    icon: 'wb_twilight',
  },
  {
    id: 'default',
    label: 'Signature',
    description: 'PetaxAI Signature',
    icon: 'auto_awesome',
  },
];

/** Applied when nothing is stored in localStorage. */
export const DEFAULT_APP_THEME: AppThemeMode = 'light';

export const THEME_STORAGE_KEY = 'mw-app-theme';
