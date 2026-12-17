import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import { AppService } from 'src/app/shared/services/app.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { SessionFacade } from 'src/app/store/session/session.facade';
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
  it('collapses to round icons that keep their names, with an expand button', () => {
    const el = setup();
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('[data-testid="nav-main"] a'));
    expect(links.length).toBe(11);
    // Labels stay for screen readers and tooltips name each icon.
    expect(
      links.every(
        (a) => a.querySelector('.sr-only') && a.title && a.classList.contains('rounded-pill')
      )
    ).toBe(true);
    expect(el.querySelector('[aria-label="Expand sidebar"]')).not.toBeNull();
    expect(el.querySelector('button[aria-label="Upgrade to Pro"]')).not.toBeNull();
  });

  it('expands with the same rounded items, visible labels and a collapse button', () => {
    const el = setup();
    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('[data-testid="nav-main"] a'));
    expect(
      links.every(
        (a) => !a.querySelector('.sr-only') && !a.title && a.classList.contains('rounded-pill')
      )
    ).toBe(true);
    expect(el.querySelector('[aria-label="Collapse sidebar"]')).not.toBeNull();
    expect(el.querySelector('section[aria-label="Upgrade to Pro"]')?.textContent).toContain(
      'Get more AI features'
    );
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
