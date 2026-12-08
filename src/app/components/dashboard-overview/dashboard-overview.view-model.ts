import { ICourseList } from 'src/app/pages/courses/modal/course-list';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import {
  IAiLearnerInsights,
  IAiLearningStep,
} from 'src/app/services/api-service/ai-learning-api.service';
import {
  ILearningHistory,
  ILearningStats,
} from 'src/app/services/api-service/learning-history-api.service';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import type { ActivityFeedItem } from './data/dashboard-demo.data';

/**
 * View model for the home dashboard (`/dashboard`). Pure builders turn store /
 * facade data into what the template renders, so the component stays thin.
 */

export type CourseProgressState = 'new' | 'in-progress' | 'completed';

export interface DashboardCourseCard {
  id: string;
  title: string;
  imageUrl: string | null;
  state: CourseProgressState;
  lessonsCompleted: number;
  lessonsTotal: number;
  percent: number;
  nextLessonTitle: string | null;
}

export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  hint: string;
  icon: string;
  /** When set, the card renders a progress bar. */
  percent?: number;
}

export interface DashboardPlanItem {
  id: string;
  icon: string;
  title: string;
  detail: string;
  route: string;
  actionLabel: string;
}

export interface DashboardInsightSummary {
  courseId: string;
  courseTitle: string;
  struggling: { label: string; detail: string } | null;
  recommended: { label: string; reason: string } | null;
  revisionCount: number;
}

export interface DashboardUpcomingItem {
  id: string;
  kind: 'live-class' | 'assessment';
  title: string;
  detail: string;
  /** ISO start time; drives the "starts in" countdown. */
  startsAt: string | null;
  isLive: boolean;
  route: string;
  actionLabel: string;
}

export interface DashboardRecommendation {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
}

export interface DashboardDailyGoal {
  id: string;
  title: string;
  detail: string;
  percent: number;
}

export interface DashboardAchievements {
  certificates: number;
  coursesCompleted: number;
  assessmentsPassed: number;
}

export interface DashboardActivityDay {
  label: string;
  count: number;
}

export interface DashboardCourseActivity {
  days: DashboardActivityDay[];
  total: number;
  completed: number;
  completionPercent: number;
}

export interface DashboardView {
  focusCourse: DashboardCourseCard | null;
  metrics: DashboardMetric[];
  /** Top courses to resume (learners) or the first courses (managers). */
  courses: DashboardCourseCard[];
  /** Every course, ranked; filtered by status in the "My courses" section. */
  allCourses: DashboardCourseCard[];
  recommendations: DashboardRecommendation[];
  plan: DashboardPlanItem[];
  insight: DashboardInsightSummary | null;
  upcoming: DashboardUpcomingItem[];
  dailyGoals: DashboardDailyGoal[];
  achievements: DashboardAchievements | null;
  activity: ActivityFeedItem[];
  /** Manager-only: courses created per day and completion. */
  courseActivity: DashboardCourseActivity | null;
}

export type CourseFilter = 'all' | CourseProgressState;

export const COURSE_FILTERS: { id: CourseFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'new', label: 'Not started' },
  { id: 'completed', label: 'Completed' },
];

/** Numbers returned by `DashboardService.fetchUploadedCourseCount()` for managers. */
export interface DashboardOverviewStats {
  totalStudents?: number;
  assignedStudents?: number;
  newStudentSubscriptions?: number;
}

export const COURSE_STATE_LABELS: Record<CourseProgressState, string> = {
  new: 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
};

const CONTINUE_LEARNING_LIMIT = 3;
const PLAN_LIMIT = 4;
const NEAR_COMPLETION_PERCENT = 75;
const RECOMMENDATION_LIMIT = 8;
const DAILY_GOAL_LIMIT = 2;

/** Map a course plus the user's lesson status list into a dashboard card. */
export function toCourseCard(course: ICourseList, statusList: ICourseStatus[]): DashboardCourseCard {
  const chapters = [...(course.chapterDetails ?? [])].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  );
  const isChapterComplete = (chapter: ICourseList['chapterDetails'][number]) =>
    (chapter.fileDetails ?? []).every((file) =>
      statusList.some((status) => status.parentId === file.id && +status.percentage === 100)
    );

  const lessonsTotal = chapters.length;
  const lessonsCompleted = chapters.filter(isChapterComplete).length;
  const percent = lessonsTotal ? Math.round((lessonsCompleted / lessonsTotal) * 100) : 0;
  const nextChapter = chapters.find((chapter) => !isChapterComplete(chapter));

  return {
    id: course.id,
    title: course.courseTitle || 'Untitled course',
    imageUrl: course.courseCoverImage || null,
    state: courseState(percent, lessonsCompleted),
    lessonsCompleted,
    lessonsTotal,
    percent,
    nextLessonTitle: nextChapter?.chapterTitle || null,
  };
}

function courseState(percent: number, lessonsCompleted: number): CourseProgressState {
  if (percent >= 100) return 'completed';
  if (lessonsCompleted > 0) return 'in-progress';
  return 'new';
}

/** In-progress first (furthest along), then not started, completed last. */
export function rankCoursesForContinue(cards: DashboardCourseCard[]): DashboardCourseCard[] {
  const order: Record<CourseProgressState, number> = { 'in-progress': 0, new: 1, completed: 2 };
  return [...cards].sort((a, b) => order[a.state] - order[b.state] || b.percent - a.percent);
}

/** The course the learner should resume next, or null when everything is done. */
export function pickFocusCourse(cards: DashboardCourseCard[]): DashboardCourseCard | null {
  const ranked = rankCoursesForContinue(cards);
  return ranked.find((card) => card.state !== 'completed') ?? null;
}

export function continueLearningCourses(cards: DashboardCourseCard[]): DashboardCourseCard[] {
  return rankCoursesForContinue(cards).slice(0, CONTINUE_LEARNING_LIMIT);
}

export function matchesSearch(title: string, term: string): boolean {
  const needle = term.trim().toLowerCase();
  return !needle || title.toLowerCase().includes(needle);
}

export function filterCourses(
  cards: DashboardCourseCard[],
  filter: CourseFilter,
  term: string
): DashboardCourseCard[] {
  return rankCoursesForContinue(cards).filter(
    (card) => (filter === 'all' || card.state === filter) && matchesSearch(card.title, term)
  );
}

/**
 * Courses to suggest: everything the learner is not enrolled in, or every
 * accessible course when there is no enrolment data (and for managers).
 */
export function buildRecommendations(
  courses: ICourseList[],
  enrolledIds: ReadonlySet<string>
): DashboardRecommendation[] {
  const notEnrolled = courses.filter((course) => !enrolledIds.has(course.id));
  const source = enrolledIds.size && notEnrolled.length ? notEnrolled : courses;
  return source.slice(0, RECOMMENDATION_LIMIT).map((course) => ({
    id: course.id,
    title: course.courseTitle || 'Untitled course',
    subtitle: course.courseDescription?.trim().slice(0, 90) || '',
    imageUrl: course.courseCoverImage || null,
  }));
}

/** The two unfinished courses closest to done. */
export function buildDailyGoals(cards: DashboardCourseCard[]): DashboardDailyGoal[] {
  return rankCoursesForContinue(cards)
    .filter((card) => card.state !== 'completed' && card.lessonsTotal > 0)
    .slice(0, DAILY_GOAL_LIMIT)
    .map((card) => ({
      id: card.id,
      title: card.title,
      detail: `${card.lessonsCompleted} of ${card.lessonsTotal} lessons complete`,
      percent: card.percent,
    }));
}

export function buildAchievements(
  cards: DashboardCourseCard[],
  stats: ILearningStats | null
): DashboardAchievements {
  return {
    certificates: stats?.certificatesEarned ?? 0,
    coursesCompleted: Math.max(
      stats?.coursesCompleted ?? 0,
      cards.filter((card) => card.state === 'completed').length
    ),
    assessmentsPassed: stats?.assessmentsPassed ?? 0,
  };
}

/** Courses created per calendar day over the last `dayCount` days (oldest first). */
export function buildCourseActivity(
  courses: ICourseList[],
  cards: DashboardCourseCard[],
  now: number,
  dayCount = 7
): DashboardCourseActivity {
  const today = new Date(now);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const days: DashboardActivityDay[] = Array.from({ length: dayCount }, (_, index) => {
    const day = new Date(todayStart - (dayCount - 1 - index) * 86_400_000);
    return { label: day.toLocaleDateString('en-US', { weekday: 'short' }), count: 0 };
  });

  courses.forEach((course) => {
    const created = new Date(course.creation_date);
    if (Number.isNaN(created.getTime())) return;
    const createdStart = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime();
    const diffDays = Math.round((todayStart - createdStart) / 86_400_000);
    if (diffDays >= 0 && diffDays < dayCount) days[dayCount - 1 - diffDays].count += 1;
  });

  const completed = cards.filter((card) => card.state === 'completed').length;
  return {
    days,
    total: cards.length,
    completed,
    completionPercent: cards.length ? Math.round((completed / cards.length) * 100) : 0,
  };
}

export function buildLearnerMetrics(
  cards: DashboardCourseCard[],
  stats: ILearningStats | null
): DashboardMetric[] {
  const nearDone = cards.filter(
    (card) => card.percent >= NEAR_COMPLETION_PERCENT && card.percent < 100
  ).length;
  const lessonsDone = cards.reduce((sum, card) => sum + card.lessonsCompleted, 0);
  const lessonsTotal = cards.reduce((sum, card) => sum + card.lessonsTotal, 0);
  const overall = cards.length
    ? Math.round(cards.reduce((sum, card) => sum + card.percent, 0) / cards.length)
    : 0;
  const taken = stats?.assessmentsTaken ?? 0;

  return [
    {
      id: 'enrolled',
      label: 'Enrolled courses',
      value: String(cards.length),
      hint: `${nearDone} near completion`,
      icon: 'menu_book',
    },
    {
      id: 'lessons',
      label: 'Completed lessons',
      value: String(lessonsDone),
      hint: `of ${lessonsTotal} · ${Math.max(0, lessonsTotal - lessonsDone)} left`,
      icon: 'task_alt',
    },
    {
      id: 'assessments',
      label: 'Assessments passed',
      value: String(stats?.assessmentsPassed ?? 0),
      hint: taken
        ? `of ${taken} taken · ${Math.round(stats?.averageScorePercent ?? 0)}% avg`
        : 'No attempts yet',
      icon: 'quiz',
    },
    {
      id: 'overall',
      label: 'Overall progress',
      value: `${overall}%`,
      hint: `across ${cards.length} ${cards.length === 1 ? 'course' : 'courses'}`,
      icon: 'trending_up',
      percent: overall,
    },
  ];
}

export function buildManagerMetrics(
  cards: DashboardCourseCard[],
  overview: DashboardOverviewStats,
  upcomingClassCount: number,
  role: string
): DashboardMetric[] {
  const students = toCount(
    role === 'teacher' ? overview.assignedStudents : (overview.totalStudents ?? overview.assignedStudents)
  );
  return [
    {
      id: 'courses',
      label: 'Courses',
      value: String(cards.length),
      hint: 'In your workspace',
      icon: 'menu_book',
    },
    {
      id: 'students',
      label: role === 'teacher' ? 'Assigned students' : 'Students',
      value: String(students),
      hint: 'Active learners',
      icon: 'group',
    },
    {
      id: 'subscriptions',
      label: 'New subscriptions',
      value: String(toCount(overview.newStudentSubscriptions)),
      hint: 'Recent enrolments',
      icon: 'person_add',
    },
    {
      id: 'live-classes',
      label: 'Upcoming live classes',
      value: String(upcomingClassCount),
      hint: 'Scheduled or live',
      icon: 'videocam',
    },
  ];
}

function toCount(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

const STEP_PRESENTATION: Record<IAiLearningStep['action'], { icon: string; actionLabel: string }> = {
  continue_lesson: { icon: 'play_circle', actionLabel: 'Continue' },
  review_missed: { icon: 'replay', actionLabel: 'Review' },
  take_assessment: { icon: 'quiz', actionLabel: 'Start' },
  retake_assessment: { icon: 'refresh', actionLabel: 'Retake' },
};

/**
 * Today's plan: the measured adaptive path for the focus course when insights
 * are available, otherwise the next lesson of each unfinished course.
 */
export function buildPlan(
  cards: DashboardCourseCard[],
  insights: IAiLearnerInsights | null,
  focusCourseId: string | null
): DashboardPlanItem[] {
  const path = insights?.measured.adaptivePath ?? [];
  if (path.length && focusCourseId) {
    return path.slice(0, PLAN_LIMIT).map((step) => {
      const isAssessment = step.action === 'take_assessment' || step.action === 'retake_assessment';
      return {
        id: `step-${step.order}-${step.refId}`,
        icon: STEP_PRESENTATION[step.action].icon,
        title: step.label,
        detail: step.reason,
        route: isAssessment
          ? DASHBOARD_NAV_ROUTES.assessments
          : DASHBOARD_NAV_ROUTES.courseDetailsFor(focusCourseId),
        actionLabel: STEP_PRESENTATION[step.action].actionLabel,
      };
    });
  }

  return rankCoursesForContinue(cards)
    .filter((card) => card.state !== 'completed' && card.lessonsTotal > 0)
    .slice(0, PLAN_LIMIT)
    .map((card) => ({
      id: `next-${card.id}`,
      icon: card.state === 'new' ? 'flag' : 'play_circle',
      title: card.nextLessonTitle || card.title,
      detail: `${card.title} · Lesson ${card.lessonsCompleted + 1} of ${card.lessonsTotal}`,
      route: DASHBOARD_NAV_ROUTES.courseDetailsFor(card.id),
      actionLabel: card.state === 'new' ? 'Start' : 'Continue',
    }));
}

export function buildInsightSummary(
  insights: IAiLearnerInsights | null,
  course: DashboardCourseCard | null
): DashboardInsightSummary | null {
  if (!insights || !course) return null;
  const gaps = insights.measured.knowledgeGaps ?? [];
  const struggling =
    gaps.find((gap) => gap.type === 'assessment_below_pass') ??
    gaps.find((gap) => gap.type === 'missed_question') ??
    null;
  const recommended = insights.measured.recommendations?.[0] ?? null;

  return {
    courseId: course.id,
    courseTitle: course.title,
    struggling: struggling ? { label: struggling.label, detail: struggling.detail } : null,
    recommended: recommended ? { label: recommended.label, reason: recommended.reason } : null,
    revisionCount: gaps.filter((gap) => gap.type === 'missed_question').length,
  };
}

export function isUpcomingLiveClass(liveClass: ILiveClass, now: number): boolean {
  if (liveClass.status === 'live') return true;
  if (liveClass.status !== 'scheduled') return false;
  const end = new Date(liveClass.scheduledEnd || liveClass.scheduledStart).getTime();
  return Number.isNaN(end) || end >= now;
}

export function buildUpcoming(
  liveClasses: ILiveClass[],
  insights: IAiLearnerInsights | null,
  now: number
): DashboardUpcomingItem[] {
  const classes = liveClasses
    .filter((liveClass) => isUpcomingLiveClass(liveClass, now))
    .sort((a, b) => new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime())
    .slice(0, 3)
    .map<DashboardUpcomingItem>((liveClass) => ({
      id: `live-${liveClass.id}`,
      kind: 'live-class',
      title: liveClass.title,
      detail: liveClass.description?.trim() || 'Live class',
      startsAt: liveClass.scheduledStart,
      isLive: liveClass.status === 'live',
      route: DASHBOARD_NAV_ROUTES.liveClassFor(liveClass.id),
      actionLabel: 'Join classroom',
    }));

  const assessments = (insights?.measured.assessments ?? [])
    .filter((assessment) => !assessment.passed)
    .slice(0, 2)
    .map<DashboardUpcomingItem>((assessment) => ({
      id: `assessment-${assessment.assessmentId}`,
      kind: 'assessment',
      title: assessment.title,
      detail:
        assessment.bestPercent == null
          ? `Pass mark ${assessment.passMarkPercent}%`
          : `Best ${assessment.bestPercent}% · pass mark ${assessment.passMarkPercent}%`,
      startsAt: null,
      isLive: false,
      route: DASHBOARD_NAV_ROUTES.assessments,
      actionLabel: assessment.attempts ? 'Retake assessment' : 'Take assessment',
    }));

  return [...classes, ...assessments];
}

/** Short relative label for a start time, e.g. "in 2h 15m". */
export function formatStartsIn(startsAt: string, now: number): string {
  const start = new Date(startsAt).getTime();
  if (Number.isNaN(start)) return '';
  const minutes = Math.round((start - now) / 60_000);
  if (minutes <= 0) return 'Starting now';
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours}h ${minutes % 60}m`;
  const days = Math.floor(hours / 24);
  return `in ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function greetingFor(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Header activity popover feed derived from the learner's courses. */
export function buildActivityFeed(cards: DashboardCourseCard[]): ActivityFeedItem[] {
  const started = cards.filter((card) => card.lessonsCompleted > 0);
  const source = started.length ? started : cards;
  return source.slice(0, 5).map((card) => ({
    title: started.length ? 'Recent course completion' : 'Subscribed course',
    subtitle: card.title,
  }));
}

// -- Redesigned learner dashboard (stat tiles, weekly chart, topics) ---------

export type DashboardCategoryColor = 'blue' | 'violet' | 'amber' | 'orange' | 'green';

export interface DashboardStatTile {
  id: 'enrolled' | 'hours' | 'score' | 'streak';
  label: string;
  /** null → not tracked yet (the template says so instead of inventing a value). */
  value: string | null;
  delta: { text: string; positive: boolean } | null;
  icon: string;
  color: DashboardCategoryColor;
}

export interface DashboardProgressPoint {
  dayLabel: string;
  percent: number;
}

export interface DashboardTopic {
  id: string;
  label: string;
  percent: number;
  color: 'violet' | 'blue' | 'green';
}

const DAY_MS = 86_400_000;
const SCORE_WINDOW_DAYS = 30;
const TOPIC_LIMIT = 3;
const TOPIC_COLORS: DashboardTopic['color'][] = ['violet', 'blue', 'green'];

function parseTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function startOfLocalDay(time: number): number {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

/** The four stat tiles beside the hero. Hours and streak await activity tracking. */
export function buildLearnerStatTiles(history: ILearningHistory | null, now: number): DashboardStatTile[] {
  const courses = history?.courses ?? [];
  const today = new Date(now);
  const enrolledThisMonth = courses.filter((course) => {
    const time = parseTime(course.enrolledAt);
    if (time === null) return false;
    const date = new Date(time);
    return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
  }).length;

  const window = SCORE_WINDOW_DAYS * DAY_MS;
  const scoresIn = (from: number, to: number) =>
    (history?.assessments ?? [])
      .filter((attempt) => {
        const time = parseTime(attempt.submittedAt);
        return attempt.scorePercent != null && time !== null && time >= from && time < to;
      })
      .map((attempt) => attempt.scorePercent as number);
  const recent = mean(scoresIn(now - window, now + 1));
  const previous = mean(scoresIn(now - 2 * window, now - window));
  const scoreChange = recent !== null && previous !== null ? Math.round(recent - previous) : null;

  return [
    {
      id: 'enrolled',
      label: 'Enrolled courses',
      value: String(courses.length),
      delta: enrolledThisMonth ? { text: `+${enrolledThisMonth} this month`, positive: true } : null,
      icon: 'menu_book',
      color: 'blue',
    },
    { id: 'hours', label: 'Learning hours', value: null, delta: null, icon: 'schedule', color: 'violet' },
    {
      id: 'score',
      label: 'Avg. score',
      value: `${Math.round(history?.stats.averageScorePercent ?? 0)}%`,
      delta:
        scoreChange === null
          ? null
          : { text: `${scoreChange >= 0 ? '+' : ''}${scoreChange}%`, positive: scoreChange >= 0 },
      icon: 'emoji_events',
      color: 'amber',
    },
    { id: 'streak', label: 'Day streak', value: null, delta: null, icon: 'local_fire_department', color: 'orange' },
  ];
}

/**
 * Cumulative overall progress at the end of each of the last 7 days (oldest
 * first). A lesson (chapter) counts from the day its last file reached 100%,
 * judged by the status `modification_date`; a later re-watch can move that date.
 */
export function buildWeeklyProgress(
  statusList: ICourseStatus[],
  enrolled: ICourseList[],
  now: number
): DashboardProgressPoint[] {
  const finishedAt = new Map<string, number>();
  statusList.forEach((status) => {
    const time = parseTime(status.modification_date);
    if (+status.percentage === 100 && time !== null) finishedAt.set(status.parentId, time);
  });

  const chapterDoneAt = enrolled
    .flatMap((course) => course.chapterDetails ?? [])
    .map((chapter) => {
      const times = (chapter.fileDetails ?? []).map((file) => finishedAt.get(file.id));
      return times.length && times.every((time) => time !== undefined)
        ? Math.max(...(times as number[]))
        : null;
    });
  const total = chapterDoneAt.length;
  const todayStart = startOfLocalDay(now);

  return Array.from({ length: 7 }, (_, index) => {
    const dayStart = new Date(todayStart);
    dayStart.setDate(dayStart.getDate() - (6 - index));
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const done = chapterDoneAt.filter((time) => time !== null && time < dayEnd.getTime()).length;
    return {
      dayLabel: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
      percent: total ? Math.round((done / total) * 100) : 0,
    };
  });
}

/** The weakest attempted assessments of the focus course. */
export function buildTopicsToPractice(insights: IAiLearnerInsights | null): DashboardTopic[] {
  return (insights?.measured.assessments ?? [])
    .filter((assessment) => assessment.latestPercent != null)
    .sort((a, b) => (a.latestPercent as number) - (b.latestPercent as number))
    .slice(0, TOPIC_LIMIT)
    .map((assessment, index) => ({
      id: assessment.assessmentId,
      label: assessment.title,
      percent: Math.round(assessment.latestPercent as number),
      color: TOPIC_COLORS[index % TOPIC_COLORS.length],
    }));
}

function formatClock(time: number): string {
  // Newer ICU puts a narrow no-break space before AM/PM.
  return new Date(time)
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    .replace(/ /g, ' ');
}

/** "Today • 7:00 PM – 8:00 PM", "Tomorrow • 10:00 AM", "Sat, Dec 12 • 10:00 AM". */
export function formatActivityTime(startsAt: string | null, endsAt: string | null, now: number): string {
  const start = parseTime(startsAt);
  if (start === null) return '';
  const dayDiff = Math.round((startOfLocalDay(start) - startOfLocalDay(now)) / DAY_MS);
  const day =
    dayDiff === 0
      ? 'Today'
      : dayDiff === 1
        ? 'Tomorrow'
        : new Date(start).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const end = parseTime(endsAt);
  return `${day} • ${formatClock(start)}${end !== null ? ` – ${formatClock(end)}` : ''}`;
}
