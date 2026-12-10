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
  surfaceContainerLow: '#F7F7FB',
  surface: '#FFFFFF',
  surfaceContainer: '#F6F8FB',
  onSurface: '#0F172A',
  onSurfaceVariant: '#475569',
  outline: '#ECEBF5',
  ink: '#0F172A',
  onInk: '#FFFFFF',
  live: '#E11D48',
  shadowCard: 'none',
};

/** Sand uses this in place of the organisation accent. */
export const SAND_ACCENT = '#22252B';

/** Sand: warm light surfaces. Rendered as a skin on top of the light theme. */
export const SAND_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#F2EFEA',
  surface: '#FFFFFF',
  surfaceContainer: '#F4F2EE',
  onSurface: '#22252B',
  onSurfaceVariant: '#5F636B',
  outline: '#E9E5DE',
  ink: '#22252B',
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
