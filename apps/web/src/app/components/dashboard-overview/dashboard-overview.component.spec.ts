import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject, EMPTY, of } from 'rxjs';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { ICourseList } from '@shared-services';
import { DashboardService } from '@web-app/pages/dashboard/dashboard.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { DemoModeService } from '@shared-services';
import { AiLearningFacade } from '@shared-services/store/ai-learning/ai-learning.facade';
import { CoursesFacade } from '@shared-services/store/courses/courses.facade';
import { EnrollmentFacade } from '@shared-services/store/enrollment/enrollment.facade';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { LiveClassesFacade } from '@shared-services/store/live-classes/live-classes.facade';
import { DashboardOverviewComponent } from './dashboard-overview.component';

describe('DashboardOverviewComponent', () => {
  let fixture: ComponentFixture<DashboardOverviewComponent>;
  let courses$: BehaviorSubject<ICourseList[]>;
  let demoMode$: BehaviorSubject<boolean>;
  let commonService: MockedObject<CommonService> & {
    loginedUserInfo: unknown;
    adminRoleType: string[];
  };
  let enrollmentFacade: MockedObject<EnrollmentFacade>;
  let liveClassesFacade: MockedObject<LiveClassesFacade>;
  let dashboardService: MockedObject<DashboardService>;

  const course = (id: string, title: string): ICourseList =>
    ({
      id,
      courseTitle: title,
      courseCoverImage: '',
      chapterDetails: [
        { id: `${id}-ch1`, chapterTitle: 'Intro', position: 1, fileDetails: [{ id: `${id}-f1` }] },
        {
          id: `${id}-ch2`,
          chapterTitle: 'Deep dive',
          position: 2,
          fileDetails: [{ id: `${id}-f2` }],
        },
      ],
    }) as unknown as ICourseList;

  afterEach(() => fixture?.destroy());

  async function setup(role: string): Promise<HTMLElement> {
    courses$ = new BehaviorSubject<ICourseList[]>([course('c1', 'Python basics')]);
    demoMode$ = new BehaviorSubject(false);

    commonService = Object.assign(
      {
        getCommonSearchText: vi.fn().mockName('CommonService.getCommonSearchText'),
      },
      {
        loginedUserInfo: { id: 'u1', role, firstName: 'Ada' },
        adminRoleType: ['organization', 'teacher'],
      }
    ) as unknown as typeof commonService;
    commonService.getCommonSearchText.mockReturnValue(of(''));

    enrollmentFacade = {
      loadMyEnrollments: vi.fn().mockName('EnrollmentFacade.loadMyEnrollments'),
      enrolledCourseIds$: of([]),
    } as unknown as typeof enrollmentFacade;
    liveClassesFacade = {
      loadUpcoming: vi.fn().mockName('LiveClassesFacade.loadUpcoming'),
      loadManaged: vi.fn().mockName('LiveClassesFacade.loadManaged'),
    } as unknown as typeof liveClassesFacade;
    liveClassesFacade.loadUpcoming.mockReturnValue(of([]));
    liveClassesFacade.loadManaged.mockReturnValue(of([]));
    dashboardService = {
      fetchUploadedCourseCount: vi.fn().mockName('DashboardService.fetchUploadedCourseCount'),
    } as unknown as typeof dashboardService;
    dashboardService.fetchUploadedCourseCount.mockResolvedValue({
      totalStudents: 12,
      newStudentSubscriptions: 3,
    } as never);

    const aiLearningFacade = {
      loadInsights: vi.fn().mockName('AiLearningFacade.loadInsights'),
    };
    aiLearningFacade.loadInsights.mockReturnValue(EMPTY);

    await TestBed.configureTestingModule({
      imports: [DashboardOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: CommonService, useValue: commonService },
        {
          provide: CoursesFacade,
          useValue: Object.assign(
            {
              loadCourses: vi.fn().mockName('CoursesFacade.loadCourses'),
            },
            {
              courses$,
              courseStatusList$: of([{ parentId: 'c1-f1', percentage: 100 }]),
              loadingCourses$: of(false),
            }
          ),
        },
        { provide: EnrollmentFacade, useValue: enrollmentFacade },
        {
          provide: LearningHistoryFacade,
          useValue: {
            load: vi.fn().mockName('LearningHistoryFacade.load'),
            history$: of(null),
          },
        },
        { provide: LiveClassesFacade, useValue: liveClassesFacade },
        { provide: AiLearningFacade, useValue: aiLearningFacade },
        { provide: DashboardService, useValue: dashboardService },
        {
          provide: DemoModeService,
          useValue: { demoMode$, demoLoading$: of(false), isDemoMode: false },
        },
        {
          provide: BrandingService,
          useValue: { branding$: of({}), displayLogoUrl: () => 'logo.svg' },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardOverviewComponent);
    fixture.detectChanges();
    // The minute ticker keeps the zone unstable, so flush the overview-stats promise directly.
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the learner hero and the featured continue-learning course', async () => {
    const el = await setup('student');

    expect(el.querySelector('h1')?.textContent?.trim()).toMatch(
      /^Good (morning|afternoon|evening), Ada! 👋$/
    );
    expect(el.textContent).toContain("Let's keep your learning journey on track.");
    expect(el.textContent).toContain('Lesson 2 of 2 • 50% complete');
    expect(el.textContent).toContain('Continue learning');
    expect(el.textContent).toContain('Next: Deep dive');
    expect(el.querySelector('a[href="/course-details/c1"]')).not.toBeNull();
    expect(enrollmentFacade.loadMyEnrollments).toHaveBeenCalledWith('u1');
    expect(liveClassesFacade.loadUpcoming).toHaveBeenCalledWith('u1');
  });

  it('shows workspace metrics without the learner plan for managers', async () => {
    const el = await setup('organization');

    expect(el.textContent).toContain('Your courses');
    expect(el.textContent).toContain('New subscriptions');
    expect(el.textContent).toContain('12');
    expect(el.textContent).not.toContain("Today's learning plan");
    expect(liveClassesFacade.loadManaged).toHaveBeenCalled();
    expect(enrollmentFacade.loadMyEnrollments).not.toHaveBeenCalled();
  });

  it('shows an empty state when the learner has no courses', async () => {
    const el = await setup('student');
    courses$.next([]);
    fixture.detectChanges();

    expect(el.textContent).toContain('You are not enrolled in any courses yet.');
    expect(el.textContent).toContain('Browse courses');
  });

  it('shows recommendations and filters the course list by status', async () => {
    const el = await setup('student');

    expect(el.textContent).toContain('AI-personalised recommendations');
    expect(el.textContent).toContain('My courses');

    const completedTab = Array.from(
      el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')
    ).find((button) => button.textContent?.trim() === 'Completed');
    completedTab?.click();
    fixture.detectChanges();

    expect(completedTab?.getAttribute('aria-pressed')).toBe('true');
    expect(el.textContent).toContain('No courses under “Completed” yet.');
  });

  it('shows daily goals and achievements for learners, course activity for managers', async () => {
    let el = await setup('student');
    expect(el.textContent).toContain('AI-suggested daily goals');
    expect(el.textContent).toContain('Achievements');
    expect(el.textContent).not.toContain('Course activity');

    fixture.destroy();
    TestBed.resetTestingModule();
    el = await setup('teacher');
    expect(el.textContent).toContain('Course activity');
    expect(el.textContent).toContain('Course completion');
    expect(el.textContent).not.toContain('AI-suggested daily goals');
  });

  it('renders sample content in demo mode', async () => {
    const el = await setup('student');
    demoMode$.next(true);
    fixture.detectChanges();

    expect(el.textContent).toContain('Advanced Machine Learning');
    expect(el.textContent).toContain('Deep learning Q&A');
  });

  it('sends the hero button to course browsing when nothing is in progress', async () => {
    const el = await setup('student');
    courses$.next([]);
    fixture.detectChanges();

    const cta = el.querySelector<HTMLAnchorElement>('[data-testid="hero-cta"]');
    expect(cta?.textContent?.trim()).toBe('Browse courses');
    expect(cta?.getAttribute('href')).toBe('/courses');
  });

  it('marks learning hours and day streak as not tracked yet', async () => {
    const el = await setup('student');
    const tiles = Array.from(el.querySelectorAll('[data-testid="stat-tile"]'));

    expect(tiles.length).toBe(4);
    expect(tiles.filter((tile) => tile.textContent?.includes('Not tracked yet')).length).toBe(2);
  });

  it('shows empty states and no NaN for a learner with nothing yet', async () => {
    const el = await setup('student');
    courses$.next([]);
    fixture.detectChanges();

    expect(el.textContent).toContain('Take an assessment to see which topics need practice.');
    expect(el.textContent).toContain('No upcoming live classes or assessments.');
    expect(el.textContent).not.toMatch(/NaN/);
  });

  it('asks the AI study assistant through AI mode', async () => {
    await setup('student');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const component = fixture.componentInstance;

    component.askAssistant('   ');
    expect(navigate).not.toHaveBeenCalled();

    component.askAssistant(' Explain x ');
    expect(navigate).toHaveBeenCalledWith(['/ai-mode'], { queryParams: { q: 'Explain x' } });
  });

  it('describes the weekly progress chart for screen readers', async () => {
    const el = await setup('student');
    const chart = el.querySelector('[data-testid="weekly-chart"]');

    expect(chart?.getAttribute('role')).toBe('img');
    expect(chart?.getAttribute('aria-label')).toContain('this week');
  });

  it('drops the old goal panel and metrics row for learners', async () => {
    const el = await setup('student');

    expect(el.textContent).not.toContain("Today's goal");
    expect(el.textContent).not.toContain('Learning overview');
    expect(el.textContent).not.toContain('AI learning insights');
  });

  it('shows the streak chip only when a streak is known', async () => {
    const el = await setup('student');
    expect(el.querySelector('[data-testid="streak-chip"]')).toBeNull();

    demoMode$.next(true);
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="streak-chip"]')?.textContent).toContain('12 day streak');
    expect(el.textContent).toContain('12.5h');
  });

  describe('accessibility', () => {
    it('gives each landmark region its own name', async () => {
      const el = await setup('student');
      const names = [...el.querySelectorAll('section[aria-labelledby], [role="region"]')].map(
        (region) => region.getAttribute('aria-label') ?? region.getAttribute('aria-labelledby')
      );

      expect(new Set(names).size).toBe(names.length);
    });

    it('starts every link name with its visible label', async () => {
      const el = await setup('student');
      const links = [...el.querySelectorAll<HTMLAnchorElement>('a[aria-label]')];

      expect(links.length).toBeGreaterThan(0);
      links.forEach((link) => {
        const visible = (link.textContent ?? '')
          .split(/\s+/)
          .filter((word) => word && !word.includes('_'))
          .join(' ');
        const label = link.getAttribute('aria-label') ?? '';
        expect(
          label.toLowerCase().startsWith(visible.toLowerCase().split(' ').slice(0, 2).join(' ')),
          `"${label}" vs visible "${visible}"`
        ).toBe(true);
      });
    });
  });
});
