import { ThemeOption, ThemeSurfacePalette, AppThemeMode } from './theme.model';

/** Neutral dark — surfaces only; brand accent stays from BrandingService. */
export const DARK_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#0F172A',
  surface: '#141414',
  surfaceContainer: '#1E293B',
  onSurface: '#F1F5F9',
  onSurfaceVariant: '#94A3B8',
  outline: '#334155',
  ink: '#F1F5F9',
  onInk: '#0F172A',
  live: '#FB7185',
  shadowCard: '0 4px 16px rgba(0, 0, 0, 0.35)',
};

/**
 * Light — "Cool Slate & Cobalt". Edit here to retheme the app; the accent
 * (#2563EB) comes from `DEFAULT_THEME_COLORS.primaryContainer` so org branding
 * can still override it.
 */
export const LIGHT_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#F1F4F9',
  surface: '#FFFFFF',
  surfaceContainer: '#F6F8FB',
  onSurface: '#0F172A',
  onSurfaceVariant: '#475569',
  outline: '#E2E8F0',
  ink: '#0F172A',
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
    id: 'default',
    label: 'Signature',
    description: 'PetaxAI Signature',
    icon: 'auto_awesome',
  },
];

/** Applied when nothing is stored in localStorage. */
export const DEFAULT_APP_THEME: AppThemeMode = 'light';

export const THEME_STORAGE_KEY = 'mw-app-theme';
