import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { LogoutService } from '@web-app/core/auth/logout.service';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { ILiveClass } from '@shared-services/api-service/live-classes-api.service';
import { AppService } from '@web-app/shared/services/app.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { LiveClassesFacade } from '@shared-services/store/live-classes/live-classes.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { DashboardSidepanelComponent } from './dashboard-sidepanel.component';

describe('DashboardSidepanelComponent', () => {
  let fixture: ComponentFixture<DashboardSidepanelComponent>;
  let liveClasses: MockedObject<LiveClassesFacade>;

  const scheduled = (id: string): ILiveClass => ({
    id,
    courseId: 'c',
    title: id,
    scheduledStart: new Date(Date.now() + 3600000).toISOString(),
    status: 'scheduled',
    provider: 'jitsi',
  });

  function setup(role = 'student', upcoming: ILiveClass[] | null = []): HTMLElement {
    liveClasses = {
      loadUpcoming: vi.fn().mockName('LiveClassesFacade.loadUpcoming'),
      upcoming$: new BehaviorSubject(upcoming),
    } as unknown as typeof liveClasses;
    liveClasses.loadUpcoming.mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [DashboardSidepanelComponent],
      providers: [
        provideRouter([]),
        { provide: LiveClassesFacade, useValue: liveClasses },
        {
          provide: SessionFacade,
          useValue: {
            sidebarCollapsed: () => false,
            setSidebarCollapsed: () => undefined,
            loginType: () => role,
            contextMode: () => null,
            activeOrganizationName: () => '',
          },
        },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'u1', role, firstName: 'Ada' },
            decodeUrl: (value: string) => value,
            getUserProfile$: () => of(null),
            transformText: (value: string) => value,
          },
        },
        { provide: AppService, useValue: { getAppVersion: () => '1.0.0' } },
        { provide: LogoutService, useValue: {} },
        {
          provide: BrandingService,
          useValue: {
            branding$: of({ appName: 'PetaxAI Learning' }),
            displayLogoUrl: () => 'assets/logo.svg',
            displayFaviconUrl: () => 'assets/icon.svg',
          },
        },
      ],
    });

    fixture = TestBed.createComponent(DashboardSidepanelComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const labels = (el: HTMLElement, list: string) =>
    Array.from(el.querySelectorAll(`[data-testid="${list}"] [data-testid="nav-label"]`)).map(
      (node) => node.textContent?.trim()
    );
  it('collapses to a rail of icons that keep their names, with an expand button', () => {
    const el = setup();
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('[data-testid="nav-main"] a'));
    expect(links.length).toBe(11);
    // Labels stay for screen readers and tooltips name each icon.
    expect(
      links.every(
        (a) => a.querySelector('.sr-only') && a.title && a.classList.contains('rounded-tile')
      )
    ).toBe(true);
    const expandLogo = el.querySelector<HTMLButtonElement>('[data-testid="logo-toggle"]')!;
    expect(expandLogo.getAttribute('aria-label')).toContain('Expand sidebar');
    expect(el.querySelector('button[aria-label="Upgrade to Pro"]')).not.toBeNull();
    expect(el.querySelectorAll('[aria-label="Expand sidebar"]')).toHaveLength(0);
    // One floating card holds the logo, the icons and the bottom actions.
    const card = el.querySelector('.sidepanel-card')!;
    expect(card.contains(el.querySelector('header'))).toBe(true);
    expect(card.contains(expandLogo)).toBe(true);
    expect(card.contains(el.querySelector('button[aria-label="Upgrade to Pro"]'))).toBe(true);
  });

  it('expands with the same rounded-square items, visible labels and a collapse button', () => {
    const el = setup();
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('[data-testid="nav-main"] a'));
    expect(
      links.every(
        (a) => !a.querySelector('.sr-only') && !a.title && a.classList.contains('rounded-tile')
      )
    ).toBe(true);
    expect(el.querySelector('[aria-label="Collapse sidebar"]')).not.toBeNull();
    expect(el.querySelector('section[aria-label="Upgrade to Pro"]')?.textContent).toContain(
      'Get more AI features'
    );
  });

  it('keeps the copyright and version in a footer card, and shows the PetaxAI mark when collapsed', () => {
    const el = setup();
    const footer = el.querySelector('.sidepanel-footer')!;
    expect(footer.textContent).toContain('All Rights Reserved');
    expect(footer.textContent).toContain('App Version');
    expect(footer.querySelector('img')).toBeNull();

    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    const mark = el.querySelector<HTMLAnchorElement>('.sidepanel-footer a')!;
    expect(mark.getAttribute('href')).toBe('https://petaxai.com');
    expect(mark.querySelector('img')?.getAttribute('src')).toContain('petaxai-icon');
    // The top logo stays the organisation brand mark.
    expect(el.querySelector('header img')?.getAttribute('src')).not.toContain('petaxai-icon');
  });

  it('toggles the sidebar when the logo is clicked, without navigating', () => {
    const el = setup();
    const changes: boolean[] = [];
    fixture.componentInstance.collapsedChange.subscribe((value) => changes.push(value));
    const logo = el.querySelector<HTMLButtonElement>('[data-testid="logo-toggle"]')!;
    expect(logo.getAttribute('aria-expanded')).toBe('true');

    logo.click();
    fixture.detectChanges();
    expect(changes).toEqual([true]);
    expect(logo.getAttribute('aria-expanded')).toBe('false');
    expect(logo.getAttribute('title')).toBe('Expand sidebar');

    logo.click();
    expect(changes).toEqual([true, false]);
  });

  it('remembers a collapse from the toggle', () => {
    const el = setup();
    const changes: boolean[] = [];
    fixture.componentInstance.collapsedChange.subscribe((value) => changes.push(value));
    el.querySelector<HTMLButtonElement>('[aria-label="Collapse sidebar"]')!.click();
    expect(changes).toEqual([true]);
  });

  it('lists the learner navigation in mockup order', () => {
    expect(labels(setup(), 'nav-main')).toEqual([
      'Home',
      'My courses',
      'Live classes',
      'AI study assistant',
      'Learning insights',
      'Certificates',
      'Assessments',
      'Library',
      'Learning calendar',
      'Pricing',
      'Settings',
    ]);
  });

  it('adds staff items after Certificates for organization accounts', () => {
    expect(labels(setup('organization'), 'nav-main')).toEqual([
      'Home',
      'My courses',
      'Live classes',
      'AI study assistant',
      'Learning insights',
      'Certificates',
      'People',
      'Reports',
      'Assessments',
      'Library',
      'Learning calendar',
      'Pricing',
      'Settings',
    ]);
  });

  it('keeps help links out of the sidebar (they live on the More page)', () => {
    const el = setup();
    expect(el.querySelector('[data-testid="nav-help"]')).toBeNull();
    expect(el.querySelector('[data-testid="nav-more-toggle"]')).toBeNull();
  });

  it('badges Live classes with the upcoming count', () => {
    const badge = setup('student', [scheduled('a'), scheduled('b')]).querySelector(
      '[data-testid="live-badge"]'
    );

    expect(badge?.querySelector('[aria-hidden="true"]')?.textContent?.trim()).toBe('2');
    expect(badge?.querySelector('.sr-only')?.textContent?.trim()).toBe('2 upcoming');
    expect(liveClasses.loadUpcoming).not.toHaveBeenCalled();
  });

  it('loads upcoming classes once when none are loaded yet', () => {
    const el = setup('student', null);

    expect(liveClasses.loadUpcoming).toHaveBeenCalledTimes(1);

    expect(liveClasses.loadUpcoming).toHaveBeenCalledWith('u1');
    expect(el.querySelector('[data-testid="live-badge"]')).toBeNull();
  });
});
