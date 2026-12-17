import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { THEME_STORAGE_KEY } from './theme.defaults';
import { ThemeService } from './theme.service';

describe('ThemeService sand mode', () => {
  const root = document.documentElement;
  const branding = { colors: { primaryContainer: '#6B4EFF', secondaryContainer: '#4B32C3' } };
  let branding$: BehaviorSubject<unknown>;
  let originalStyle: string | null;
  let originalTheme: string | null;
  let originalStored: string | null;

  beforeEach(() => {
    originalStyle = root.getAttribute('style');
    originalTheme = root.getAttribute('data-theme');
    originalStored = localStorage.getItem(THEME_STORAGE_KEY);
    localStorage.removeItem(THEME_STORAGE_KEY);
    branding$ = new BehaviorSubject<unknown>(branding);
    TestBed.configureTestingModule({
      providers: [
        { provide: BrandingService, useValue: { branding, branding$, reapplyDom: () => {} } },
      ],
    });
  });

  afterEach(() => {
    originalStyle === null
      ? root.removeAttribute('style')
      : root.setAttribute('style', originalStyle);
    originalTheme === null
      ? root.removeAttribute('data-theme')
      : root.setAttribute('data-theme', originalTheme);
    root.removeAttribute('data-skin');
    originalStored === null
      ? localStorage.removeItem(THEME_STORAGE_KEY)
      : localStorage.setItem(THEME_STORAGE_KEY, originalStored);
  });

  const token = (name: string) => root.style.getPropertyValue(name);

  it('renders as a light skin with warm surfaces and a charcoal accent', () => {
    TestBed.inject(ThemeService).setTheme('sand');

    expect(root.getAttribute('data-theme')).toBe('light');
    expect(root.getAttribute('data-skin')).toBe('sand');
    expect(token('--ds-background')).toBe('#F4F1EA');
    expect(token('--ds-primary')).toBe('#18191C');
  });

  it('leaves nothing behind when switching back to light', () => {
    const service = TestBed.inject(ThemeService);
    service.setTheme('sand');
    service.setTheme('light');

    expect(root.hasAttribute('data-skin')).toBe(false);
    expect(token('--ds-primary')).toBe('#6B4EFF');
    expect(token('--ds-background')).toBe('#E8E8E8');
  });

  it('keeps the charcoal accent after a branding update', async () => {
    const service = TestBed.inject(ThemeService);
    service.init();
    service.setTheme('sand');

    root.style.setProperty('--ds-primary', '#6B4EFF');
    branding$.next(branding);
    await Promise.resolve();

    expect(token('--ds-primary')).toBe('#18191C');
  });

  it('restores a stored sand choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sand');

    expect(TestBed.inject(ThemeService).mode).toBe('sand');
  });

  it('falls back to light for an unknown stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'neon');

    expect(TestBed.inject(ThemeService).mode).toBe('light');
  });
});
