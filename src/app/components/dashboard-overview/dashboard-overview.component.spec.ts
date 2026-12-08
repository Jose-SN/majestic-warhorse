import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, EMPTY, of } from 'rxjs';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';
import { DashboardService } from 'src/app/pages/dashboard/dashboard.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import { AiLearningFacade } from 'src/app/store/ai-learning/ai-learning.facade';
import { CoursesFacade } from 'src/app/store/courses/courses.facade';
import { EnrollmentFacade } from 'src/app/store/enrollment/enrollment.facade';
import { LearningHistoryFacade } from 'src/app/store/learning-history/learning-history.facade';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { DashboardOverviewComponent } from './dashboard-overview.component';

describe('DashboardOverviewComponent', () => {
  let fixture: ComponentFixture<DashboardOverviewComponent>;
  let courses$: BehaviorSubject<ICourseList[]>;
  let demoMode$: BehaviorSubject<boolean>;
  let commonService: jasmine.SpyObj<CommonService> & { loginedUserInfo: unknown; adminRoleType: string[] };
  let enrollmentFacade: jasmine.SpyObj<EnrollmentFacade>;
  let liveClassesFacade: jasmine.SpyObj<LiveClassesFacade>;
  let dashboardService: jasmine.SpyObj<DashboardService>;

  const course = (id: string, title: string): ICourseList =>
    ({
      id,
      courseTitle: title,
      courseCoverImage: '',
      chapterDetails: [
        { id: `${id}-ch1`, chapterTitle: 'Intro', position: 1, fileDetails: [{ id: `${id}-f1` }] },
        { id: `${id}-ch2`, chapterTitle: 'Deep dive', position: 2, fileDetails: [{ id: `${id}-f2` }] },
      ],
    }) as unknown as ICourseList;

  afterEach(() => fixture?.destroy());

  async function setup(role: string): Promise<HTMLElement> {
    courses$ = new BehaviorSubject<ICourseList[]>([course('c1', 'Python basics')]);
    demoMode$ = new BehaviorSubject(false);

    commonService = Object.assign(
      jasmine.createSpyObj<CommonService>('CommonService', ['getCommonSearchText', 'setActivityFeed']),
      { loginedUserInfo: { id: 'u1', role, firstName: 'Ada' }, adminRoleType: ['organization', 'teacher'] }
    );
    commonService.getCommonSearchText.and.returnValue(of(''));

    enrollmentFacade = jasmine.createSpyObj<EnrollmentFacade>('EnrollmentFacade', ['loadMyEnrollments'], {
      enrolledCourseIds$: of([]),
    });
    liveClassesFacade = jasmine.createSpyObj<LiveClassesFacade>('LiveClassesFacade', ['loadUpcoming', 'loadManaged']);
    liveClassesFacade.loadUpcoming.and.returnValue(of([]));
    liveClassesFacade.loadManaged.and.returnValue(of([]));
    dashboardService = jasmine.createSpyObj<DashboardService>('DashboardService', ['fetchUploadedCourseCount']);
    dashboardService.fetchUploadedCourseCount.and.resolveTo({ totalStudents: 12, newStudentSubscriptions: 3 } as never);

    const aiLearningFacade = jasmine.createSpyObj<AiLearningFacade>('AiLearningFacade', ['loadInsights']);
    aiLearningFacade.loadInsights.and.returnValue(EMPTY);

    await TestBed.configureTestingModule({
      imports: [DashboardOverviewComponent],
      providers: [
        provideRouter([]),
        { provide: CommonService, useValue: commonService },
        {
          provide: CoursesFacade,
          useValue: Object.assign(jasmine.createSpyObj<CoursesFacade>('CoursesFacade', ['loadCourses']), {
            courses$,
            courseStatusList$: of([{ parentId: 'c1-f1', percentage: 100 }]),
            loadingCourses$: of(false),
          }),
        },
        { provide: EnrollmentFacade, useValue: enrollmentFacade },
        {
          provide: LearningHistoryFacade,
          useValue: jasmine.createSpyObj<LearningHistoryFacade>('LearningHistoryFacade', ['load'], {
            history$: of(null),
          }),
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

  it('shows the learner greeting, goal and continue-learning card', async () => {
    const el = await setup('student');

    expect(el.querySelector('h1')?.textContent).toContain('Ada');
    expect(el.textContent).toContain("Today's goal");
    expect(el.textContent).toContain('1 / 2 lessons');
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

    const completedTab = Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')).find(
      (button) => button.textContent?.trim() === 'Completed'
    );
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
});
