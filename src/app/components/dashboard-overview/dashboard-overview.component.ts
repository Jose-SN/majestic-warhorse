import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  Observable,
  catchError,
  distinctUntilChanged,
  filter,
  map,
  of,
  skip,
  switchMap,
  timer,
} from 'rxjs';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { DashboardService } from 'src/app/pages/dashboard/dashboard.service';
import { IAiLearnerInsights } from 'src/app/services/api-service/ai-learning-api.service';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import { AiLearningFacade } from 'src/app/store/ai-learning/ai-learning.facade';
import { CoursesFacade } from 'src/app/store/courses/courses.facade';
import { EnrollmentFacade } from 'src/app/store/enrollment/enrollment.facade';
import { LearningHistoryFacade } from 'src/app/store/learning-history/learning-history.facade';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { createDashboardDemoView } from './data/dashboard-demo.data';
import {
  COURSE_FILTERS,
  COURSE_STATE_LABELS,
  CourseFilter,
  CourseProgressState,
  DashboardOverviewStats,
  DashboardView,
  buildAchievements,
  buildActivityFeed,
  buildCourseActivity,
  buildDailyGoals,
  buildInsightSummary,
  buildLearnerMetrics,
  buildManagerMetrics,
  buildPlan,
  buildRecommendations,
  buildUpcoming,
  continueLearningCourses,
  filterCourses,
  matchesSearch,
  formatStartsIn,
  greetingFor,
  isUpcomingLiveClass,
  pickFocusCourse,
  toCourseCard,
} from './dashboard-overview.view-model';

/**
 * Home dashboard (`/dashboard`). Learners get today's goal, progress metrics,
 * continue-learning cards, a plan and measured insights for their focus course,
 * recommendations, a filterable course list, upcoming live classes / assessments,
 * daily goals, achievements and recent activity. Managers (organization, teacher)
 * get workspace metrics, recommendations, their courses, upcoming live classes,
 * course activity and completion. Layout is mobile-first (phone → tablet → desktop).
 */
@Component({
  selector: 'app-dashboard-overview',
  imports: [DatePipe, NgTemplateOutlet, RouterLink],
  templateUrl: './dashboard-overview.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardOverviewComponent implements OnInit {
  private readonly coursesFacade = inject(CoursesFacade);
  private readonly enrollmentFacade = inject(EnrollmentFacade);
  private readonly learningHistoryFacade = inject(LearningHistoryFacade);
  private readonly liveClassesFacade = inject(LiveClassesFacade);
  private readonly aiLearningFacade = inject(AiLearningFacade);
  private readonly dashboardService = inject(DashboardService);
  private readonly commonService = inject(CommonService);
  private readonly demoModeService = inject(DemoModeService);
  private readonly brandingService = inject(BrandingService);
  private readonly destroyRef = inject(DestroyRef);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly courseFilters = COURSE_FILTERS;
  private readonly pageSize = 6;
  readonly today = new Date();
  readonly greeting = greetingFor(this.today);

  private readonly user = this.commonService.loginedUserInfo;
  private readonly role = this.user?.role ?? '';
  private readonly userId = this.user?.id ?? '';
  readonly isManager = this.commonService.adminRoleType.includes(this.role);
  readonly firstName = (this.user?.firstName || this.user?.first_name || this.user?.name || '').trim();

  readonly isDemo = toSignal(this.demoModeService.demoMode$, {
    initialValue: this.demoModeService.isDemoMode,
  });
  private readonly isDemoLoading = toSignal(this.demoModeService.demoLoading$, {
    initialValue: false,
  });
  private readonly courses = toSignal(this.coursesFacade.courses$, { initialValue: [] });
  private readonly statusList = toSignal(this.coursesFacade.courseStatusList$, { initialValue: [] });
  private readonly loadingCourses = toSignal(this.coursesFacade.loadingCourses$, {
    initialValue: false,
  });
  private readonly enrolledIds = toSignal(this.enrollmentFacade.enrolledCourseIds$, {
    initialValue: [],
  });
  private readonly history = toSignal(this.learningHistoryFacade.history$, { initialValue: null });
  private readonly searchText = toSignal(this.commonService.getCommonSearchText(), {
    initialValue: '',
  });
  readonly brandLogo = toSignal(
    this.brandingService.branding$.pipe(map((branding) => this.brandingService.displayLogoUrl(branding))),
    { initialValue: this.brandingService.displayLogoUrl() }
  );
  /** Minute tick so "starts in" labels stay current. */
  private readonly now = toSignal(timer(0, 60_000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });

  private readonly liveClasses = signal<ILiveClass[]>([]);
  private readonly insights = signal<IAiLearnerInsights | null>(null);
  private readonly overviewStats = signal<DashboardOverviewStats>({});
  readonly courseFilter = signal<CourseFilter>('all');
  private readonly visibleCount = signal(this.pageSize);

  readonly loading = computed(
    () => this.isDemoLoading() || (!this.isDemo() && this.loadingCourses() && !this.courses().length)
  );

  private readonly enrolledSet = computed(
    () => new Set(this.isManager ? [] : this.enrolledIds())
  );

  /** Learners with enrolments see only enrolled courses; others see everything accessible. */
  private readonly courseCards = computed(() => {
    const enrolled = this.enrolledSet();
    const courses = enrolled.size
      ? this.courses().filter((course) => enrolled.has(course.id))
      : this.courses();
    const statusList = this.statusList();
    return courses.map((course) => toCourseCard(course, statusList));
  });

  private readonly focusCourse = computed(() => pickFocusCourse(this.courseCards()));
  private readonly insightsCourseId$ = toObservable(
    computed(() => (this.isDemo() ? null : (this.focusCourse()?.id ?? null)))
  );

  private readonly liveView = computed<DashboardView>(() => {
    const cards = this.courseCards();
    const focus = this.focusCourse();
    const insights = this.isManager ? null : this.insights();
    const now = this.now();
    const stats = this.history()?.stats ?? null;
    const upcomingClassCount = this.liveClasses().filter((c) => isUpcomingLiveClass(c, now)).length;

    return {
      focusCourse: focus,
      metrics: this.isManager
        ? buildManagerMetrics(cards, this.overviewStats(), upcomingClassCount, this.role)
        : buildLearnerMetrics(cards, stats),
      courses: continueLearningCourses(cards),
      allCourses: cards,
      recommendations: buildRecommendations(this.courses(), this.enrolledSet()),
      plan: this.isManager ? [] : buildPlan(cards, insights, focus?.id ?? null),
      insight: buildInsightSummary(insights, focus),
      upcoming: buildUpcoming(this.liveClasses(), insights, now),
      dailyGoals: this.isManager ? [] : buildDailyGoals(cards),
      achievements: this.isManager ? null : buildAchievements(cards, stats),
      activity: buildActivityFeed(cards),
      courseActivity: this.isManager ? buildCourseActivity(this.courses(), cards, now) : null,
    };
  });

  private readonly demoView = computed(() => (this.isDemo() ? createDashboardDemoView(Date.now()) : null));

  readonly view = computed<DashboardView>(() => this.demoView() ?? this.liveView());

  /** "My courses" list: status filter + header search, revealed a page at a time. */
  private readonly filteredCourses = computed(() =>
    filterCourses(this.view().allCourses, this.courseFilter(), this.searchText())
  );
  readonly visibleCourses = computed(() => this.filteredCourses().slice(0, this.visibleCount()));
  readonly hiddenCourseCount = computed(
    () => this.filteredCourses().length - this.visibleCourses().length
  );
  readonly hasSearch = computed(() => !!this.searchText().trim());
  readonly activeFilterLabel = computed(
    () => COURSE_FILTERS.find((filter) => filter.id === this.courseFilter())?.label ?? ''
  );
  readonly recommendations = computed(() =>
    this.view().recommendations.filter((item) => matchesSearch(item.title, this.searchText()))
  );
  readonly activityPeak = computed(() =>
    Math.max(1, ...(this.view().courseActivity?.days.map((day) => day.count) ?? []))
  );

  constructor() {
    effect(() => {
      this.commonService.setActivityFeed(structuredClone(this.view().activity));
    });
  }

  ngOnInit(): void {
    // Leaving demo mode refreshes live data; the store subscriptions re-derive the view.
    this.demoModeService.demoMode$
      .pipe(
        skip(1),
        filter((isDemo) => !isDemo),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.coursesFacade.loadCourses());

    this.loadLiveClasses();

    if (this.isManager) {
      void this.loadOverviewStats();
      return;
    }

    if (this.userId) {
      this.enrollmentFacade.loadMyEnrollments(this.userId);
      this.learningHistoryFacade.load(this.userId);
    }
    this.watchFocusCourseInsights();
  }

  stateLabel(state: CourseProgressState): string {
    return COURSE_STATE_LABELS[state];
  }

  setCourseFilter(filter: CourseFilter): void {
    this.courseFilter.set(filter);
    this.visibleCount.set(this.pageSize);
  }

  showMoreCourses(): void {
    this.visibleCount.update((count) => count + this.pageSize);
  }

  startsIn(startsAt: string): string {
    return formatStartsIn(startsAt, this.now());
  }

  private loadLiveClasses(): void {
    if (!this.isManager && !this.userId) return;
    const source$: Observable<ILiveClass[]> = this.isManager
      ? this.liveClassesFacade.loadManaged()
      : this.liveClassesFacade.loadUpcoming(this.userId);
    source$
      .pipe(
        catchError(() => of<ILiveClass[]>([])),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((classes) => this.liveClasses.set(classes));
  }

  /** Measured (non-LLM) insights for the course the learner should resume. */
  private watchFocusCourseInsights(): void {
    this.insightsCourseId$
      .pipe(
        distinctUntilChanged(),
        switchMap((courseId) =>
          courseId
            ? this.aiLearningFacade.loadInsights(courseId, false).pipe(catchError(() => of(null)))
            : of(null)
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((insights) => this.insights.set(insights));
  }

  private async loadOverviewStats(): Promise<void> {
    try {
      this.overviewStats.set((await this.dashboardService.fetchUploadedCourseCount()) ?? {});
    } catch {
      this.overviewStats.set({});
    }
  }
}
