import { ThemeOption, ThemeSurfacePalette, AppThemeMode } from './theme.model';

/** Neutral dark — surfaces only; brand accent stays from BrandingService. */
export const DARK_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#0F172A',
  surface: '#141414',
  surfaceContainer: '#1E293B',
  onSurface: '#F1F5F9',
  onSurfaceVariant: '#94A3B8',
  outline: '#334155',
};

/** Light — neutral-slate surfaces (uploaded reference); accents flattened. */
export const LIGHT_THEME_SURFACES: ThemeSurfacePalette = {
  surfaceContainerLow: '#F8FBFE',
  surface: '#FFFFFF',
  surfaceContainer: '#ECEEF1',
  onSurface: '#3A3A3A',
  onSurfaceVariant: '#747474',
  outline: '#E2E8F0',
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
