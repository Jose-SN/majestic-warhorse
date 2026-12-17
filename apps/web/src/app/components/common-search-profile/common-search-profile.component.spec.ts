import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LogoutService } from '@web-app/core/auth/logout.service';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { ThemeService } from '@web-app/core/theme/theme.service';
import { NotificationBellComponent } from '@web-app/components/notification-bell/notification-bell.component';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonSearchProfileComponent } from './common-search-profile.component';

describe('CommonSearchProfileComponent', () => {
  let fixture: ComponentFixture<CommonSearchProfileComponent>;
  let el: HTMLElement;
  let contextMode: 'organization' | 'personal' | null;

  beforeEach(() => {
    contextMode = null;
    TestBed.configureTestingModule({
      imports: [CommonSearchProfileComponent],
      providers: [
        provideRouter([]),
        {
          provide: SessionFacade,
          useValue: {
            loginType: () => 'student',
            activeOrganizationName: () => '',
            contextMode: () => contextMode,
          },
        },
        { provide: LogoutService, useValue: {} },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'u1', role: 'student', firstName: 'Ada', contact: { email: 'ada@example.org', phone: '07990268510' } },
            decodeUrl: (value: string) => value,
            getProfileImageUrl: () => 'https://cdn.test/ada.png',
            getUserProfile$: () => of(null),
            transformText: (value: string) => value,
          },
        },
        {
          provide: BrandingService,
          useValue: { branding$: of({ appName: 'PetaxAI Learning' }), displayLogoUrl: () => 'assets/logo.svg' },
        },
        { provide: ThemeService, useValue: { options: [], mode: 'light', mode$: of('light') } },
      ],
    }).overrideComponent(CommonSearchProfileComponent, {
      remove: { imports: [NotificationBellComponent] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });

    fixture = TestBed.createComponent(CommonSearchProfileComponent);
    fixture.detectChanges();
    fixture.componentInstance.isMobileViewport.set(false);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('prompts for courses, lessons and topics', () => {
    expect(el.querySelector('input[type="text"]')?.getAttribute('placeholder')).toBe(
      'Search courses, lessons and topics…'
    );
  });

  it('drops the page title on the desktop home page, as in the mockup', () => {
    expect(el.querySelector('.page-title')).toBeNull();
  });

  it('offers help and keeps the notification bell', () => {
    expect(el.querySelector('a[aria-label="Help"]')?.getAttribute('href')).toBe('/how-it-works');
    expect(el.querySelector('app-notification-bell')).not.toBeNull();
  });

  it('shows the profile photo in the avatar', () => {
    const img = el.querySelector<HTMLImageElement>('button[aria-label="Open account menu"] img')!;
    expect(img.getAttribute('src')).toBe('https://cdn.test/ada.png');
  });

  it('falls back to the brand logo when the photo fails to load', () => {
    const img = el.querySelector<HTMLImageElement>('button[aria-label="Open account menu"] img')!;
    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img.getAttribute('src')).toBe('assets/logo.svg');
  });

  it('opens the account menu from the avatar', () => {
    const avatar = el.querySelector<HTMLButtonElement>('button[aria-label="Open account menu"]')!;
    expect(avatar.getAttribute('aria-expanded')).toBe('false');

    avatar.click();
    fixture.detectChanges();

    expect(avatar.getAttribute('aria-expanded')).toBe('true');
    const items = Array.from(el.querySelectorAll('[role="menu"] [role="menuitem"]')).map((node) =>
      node.textContent?.replace('logout', '').trim()
    );
    expect(items).toEqual(['Account', 'Switch context', 'Log Out']);
  });

  it('names the active context when the user is on their own', () => {
    contextMode = 'personal';
    expect(fixture.componentInstance.organizationName).toBe('Learning on your own');
  });

  it('shows who is signed in at the top of the account menu', () => {
    el.querySelector<HTMLButtonElement>('button[aria-label="Open account menu"]')!.click();
    fixture.detectChanges();
    const details = el.querySelector('[data-testid="user-menu-details"]')?.textContent ?? '';
    expect(details).toContain('Ada');
    expect(details).toContain('student');
    expect(details).toContain('ada@example.org');
    expect(details).toContain('07990268510');
  });

  it('toggles the navigation menu from the keyboard', () => {
    const menu = el.querySelector<HTMLElement>('[data-menu="6"]')!;
    expect(menu.getAttribute('role')).toBe('button');
    expect(menu.tabIndex).toBe(0);
    expect(menu.getAttribute('aria-expanded')).toBe('false');

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(menu.getAttribute('aria-expanded')).toBe('true');
  });
});
