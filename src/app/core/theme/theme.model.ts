/** App-wide appearance modes (independent of org brand accents). */
export type AppThemeMode = 'default' | 'dark' | 'light' | 'sand';

export interface ThemeOption {
  id: AppThemeMode;
  label: string;
  description: string;
  icon: string;
}

export interface ThemeSurfacePalette {
  /** Primary card surface. */
  surface: string;
  /** Nested inner tile / secondary surface inside cards. */
  surfaceContainer: string;
  /** Page canvas background. */
  surfaceContainerLow: string;
  /** Primary text. */
  onSurface: string;
  /** Muted secondary text. */
  onSurfaceVariant: string;
  /** Hairline border. */
  outline: string;
  /** Fill for active pills, selected filters and primary CTAs. */
  ink: string;
  /** Text / icons on an `ink` fill. */
  onInk: string;
  /** Live badges and progress indicators. */
  live: string;
  /** Card elevation (`none` = surface contrast + border only). */
  shadowCard: string;
}
