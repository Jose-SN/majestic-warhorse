import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { ThemeService } from 'src/app/core/theme/theme.service';
import { NotificationBellComponent } from 'src/app/components/notification-bell/notification-bell.component';
import { CommonService } from 'src/app/shared/services/common.service';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonSearchProfileComponent } from './common-search-profile.component';

describe('CommonSearchProfileComponent', () => {
  let fixture: ComponentFixture<CommonSearchProfileComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CommonSearchProfileComponent],
      providers: [
        provideRouter([]),
        {
          provide: SessionFacade,
          useValue: { loginType: () => 'student', activeOrganizationName: () => '' },
        },
        { provide: LogoutService, useValue: {} },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'u1', role: 'student', firstName: 'Ada' },
            decodeUrl: (value: string) => value,
            getActivityFeed$: () => of([]),
            getUserProfile$: () => of(null),
            transformText: (value: string) => value,
          },
        },
        { provide: DemoModeService, useValue: { demoMode$: of(false), isDemoMode: false, isDemoLoading: false } },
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

  it('opens the account menu from the avatar', () => {
    const avatar = el.querySelector<HTMLButtonElement>('button[aria-label="Open account menu"]')!;
    expect(avatar.getAttribute('aria-expanded')).toBe('false');

    avatar.click();
    fixture.detectChanges();

    expect(avatar.getAttribute('aria-expanded')).toBe('true');
    const items = Array.from(el.querySelectorAll('[role="menu"] [role="menuitem"]')).map((node) =>
      node.textContent?.replace('logout', '').trim()
    );
    expect(items).toEqual(['Account', 'Switch Organization', 'Log Out']);
  });
});
