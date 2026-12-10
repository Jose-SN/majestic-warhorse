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
import { Router, RouterLink } from '@angular/router';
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
  DashboardCourseCard,
  DashboardOverviewStats,
  DashboardStatTile,
  DashboardTopic,
  DashboardUpcomingItem,
  DashboardView,
  buildAchievements,
  buildActivityFeed,
  buildCourseActivity,
  buildDailyGoals,
  buildLearnerMetrics,
  buildLearnerStatTiles,
  buildManagerMetrics,
  buildPlan,
  buildRecommendations,
  buildTopicsToPractice,
  buildUpcoming,
  buildWeeklyProgress,
  continueLearningCourses,
  filterCourses,
  matchesSearch,
  formatActivityTime,
  formatStartsIn,
  greetingFor,
  isUpcomingLiveClass,
  pickFocusCourse,
  rankCoursesForContinue,
  toCourseCard,
} from './dashboard-overview.view-model';

/** Progress donut radius (SVG user units) and its circumference. */
const DONUT_RADIUS = 40;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
/** Weekly line chart plot area inside its 300×120 viewBox. */
const CHART = { left: 36, right: 288, top: 12, bottom: 92 } as const;
const OTHER_COURSE_LIMIT = 3;

/**
 * Home dashboard (`/dashboard`). Learners get a hero, four stat tiles, continue
 * learning, upcoming activities, the AI study assistant, weekly progress, topics
 * to practise and a learning plan, then recommendations, a filterable course
 * list, daily goals, achievements and recent activity. Managers (organization, teacher)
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
  private readonly router = inject(Router);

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
  readonly heroGreeting = `${this.greeting}${this.firstName ? ', ' + this.firstName : ''}! 👋`;
  /** Literal class names so Tailwind's source scan generates them. */
  readonly tileIconClass: Record<DashboardStatTile['color'], string> = {
    blue: 'bg-cat-blue-soft text-cat-blue',
    violet: 'bg-cat-violet-soft text-cat-violet',
    amber: 'bg-cat-amber-soft text-cat-amber',
    orange: 'bg-cat-orange-soft text-cat-orange',
    green: 'bg-cat-green-soft text-cat-green',
  };
  readonly topicFillClass: Record<DashboardTopic['color'], string> = {
    violet: 'bg-cat-violet',
    blue: 'bg-cat-blue',
    green: 'bg-cat-green',
  };
  readonly donutRadius = DONUT_RADIUS;
  readonly donutCircumference = DONUT_CIRCUMFERENCE;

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
  private readonly visibleCourseList = computed(() => {
    const enrolled = this.enrolledSet();
    return enrolled.size ? this.courses().filter((course) => enrolled.has(course.id)) : this.courses();
  });

  private readonly courseCards = computed(() => {
    const statusList = this.statusList();
    return this.visibleCourseList().map((course) => toCourseCard(course, statusList));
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
      upcoming: buildUpcoming(this.liveClasses(), insights, now),
      statTiles: this.isManager ? [] : buildLearnerStatTiles(this.history(), now),
      weeklyProgress: this.isManager
        ? []
        : buildWeeklyProgress(this.statusList(), this.visibleCourseList(), now),
      topics: buildTopicsToPractice(insights),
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
  /** Continue learning: other unfinished courses beside the featured one. */
  readonly otherCourses = computed(() => {
    const focusId = this.view().focusCourse?.id;
    return rankCoursesForContinue(this.view().allCourses)
      .filter((course) => course.id !== focusId && course.state !== 'completed')
      .slice(0, OTHER_COURSE_LIMIT);
  });
  readonly overallPercent = computed(
    () => this.view().metrics.find((metric) => metric.id === 'overall')?.percent ?? 0
  );
  /** Days in the current streak; null until activity tracking provides it. */
  readonly streakDays = computed(
    () => this.view().statTiles.find((tile) => tile.id === 'streak')?.value ?? null
  );
  readonly practicePrompt = computed(() => {
    const focus = this.view().focusCourse;
    return focus ? `Generate practice questions for ${focus.title}` : 'Generate practice questions';
  });
  /** Weekly line chart geometry plus a one-sentence summary for screen readers. */
  readonly progressChart = computed(() => {
    const points = this.view().weeklyProgress;
    const plotHeight = CHART.bottom - CHART.top;
    const step = points.length > 1 ? (CHART.right - CHART.left) / (points.length - 1) : 0;
    const coords = points.map((point, index) => ({
      ...point,
      x: CHART.left + index * step,
      y: CHART.bottom - (point.percent / 100) * plotHeight,
    }));
    const first = points[0]?.percent ?? 0;
    const last = points.at(-1)?.percent ?? 0;
    const summary =
      last > first
        ? `Overall progress rose from ${first}% to ${last}% this week`
        : last < first
          ? `Overall progress fell from ${first}% to ${last}% this week`
          : `Overall progress stayed at ${last}% this week`;
    return {
      coords,
      line: coords.map((c) => `${c.x},${c.y}`).join(' '),
      last: coords.at(-1) ?? null,
      summary,
      gridLines: [0, 50, 100].map((value) => ({ value, y: CHART.bottom - (value / 100) * plotHeight })),
      left: CHART.left,
      right: CHART.right,
    };
  });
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

  activityTime(item: DashboardUpcomingItem): string {
    return formatActivityTime(item.startsAt, item.endsAt, this.now());
  }

  lessonLabel(course: DashboardCourseCard): string {
    const lesson = Math.min(course.lessonsCompleted + 1, course.lessonsTotal);
    return `Lesson ${lesson} of ${course.lessonsTotal} • ${course.percent}% complete`;
  }

  /** Opens AI mode with the question pre-filled; AI mode never auto-sends it. */
  askAssistant(question: string): void {
    const q = question.trim();
    if (!q) return;
    void this.router.navigate([this.routes.aiMode], { queryParams: { q } });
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
