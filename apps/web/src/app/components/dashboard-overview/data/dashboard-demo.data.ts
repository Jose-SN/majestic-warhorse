import type { DashboardView } from '../dashboard-overview.view-model';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';

/** Sample content shown on the home dashboard while demo mode is on. */

export interface ActivityFeedItem {
  title: string;
  subtitle: string;
}

export const DASHBOARD_DEMO_ACTIVITY_FEED: ActivityFeedItem[] = [
  { title: 'Course completion', subtitle: 'Recent Course & Goals' },
  { title: 'New badge earned', subtitle: 'Recent Course & Goals' },
];

/** Built per call so the live-class countdown is relative to `now`. */
export function createDashboardDemoView(now: number): DashboardView {
  const inMinutes = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
  const courses: DashboardView['courses'] = [
    {
      id: 'demo-ml',
      title: 'Advanced Machine Learning',
      imageUrl: null,
      state: 'in-progress',
      lessonsCompleted: 14,
      lessonsTotal: 16,
      percent: 88,
      nextLessonTitle: 'Regularisation techniques',
    },
    {
      id: 'demo-ux',
      title: 'UI/UX Design Principles',
      imageUrl: null,
      state: 'in-progress',
      lessonsCompleted: 10,
      lessonsTotal: 12,
      percent: 83,
      nextLessonTitle: 'Usability testing',
    },
    {
      id: 'demo-ds',
      title: 'Data Structures in Python',
      imageUrl: null,
      state: 'in-progress',
      lessonsCompleted: 6,
      lessonsTotal: 14,
      percent: 43,
      nextLessonTitle: 'Binary search trees',
    },
  ];

  const allCourses: DashboardView['courses'] = [
    ...courses,
    {
      id: 'demo-stats',
      title: 'Statistics for Data Science',
      imageUrl: null,
      state: 'completed',
      lessonsCompleted: 10,
      lessonsTotal: 10,
      percent: 100,
      nextLessonTitle: null,
    },
  ];

  return {
    focusCourse: courses[0],
    courses,
    allCourses,
    recommendations: [
      { id: 'demo-rec-1', title: 'Neural Network Fundamentals', subtitle: 'Builds on Advanced Machine Learning', imageUrl: null },
      { id: 'demo-rec-2', title: 'Design Systems in Practice', subtitle: 'Next step after UI/UX principles', imageUrl: null },
      { id: 'demo-rec-3', title: 'Algorithms and Complexity', subtitle: 'Pairs with Data Structures in Python', imageUrl: null },
      { id: 'demo-rec-4', title: 'Critical Thinking', subtitle: 'Analysis and reasoning', imageUrl: null },
    ],
    dailyGoals: [
      { id: 'demo-ml', title: 'Advanced Machine Learning', detail: '14 of 16 lessons complete', percent: 88 },
      { id: 'demo-ux', title: 'UI/UX Design Principles', detail: '10 of 12 lessons complete', percent: 83 },
    ],
    achievements: { certificates: 1, coursesCompleted: 1, assessmentsPassed: 5 },
    activity: DASHBOARD_DEMO_ACTIVITY_FEED,
    courseActivity: {
      days: ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'].map((label, index) => ({
        label,
        count: [1, 3, 2, 0, 1, 4, 2][index],
      })),
      total: 10,
      completed: 3,
      completionPercent: 30,
    },
    metrics: [
      { id: 'enrolled', label: 'Enrolled courses', value: '4', hint: '2 near completion', icon: 'menu_book' },
      { id: 'lessons', label: 'Completed lessons', value: '34', hint: 'of 52 · 18 left', icon: 'task_alt' },
      { id: 'assessments', label: 'Assessments passed', value: '5', hint: 'of 6 taken · 81% avg', icon: 'quiz' },
      {
        id: 'overall',
        label: 'Overall progress',
        value: '65%',
        hint: 'across 4 courses',
        icon: 'trending_up',
        percent: 65,
      },
    ],
    plan: [
      {
        id: 'demo-plan-1',
        icon: 'play_circle',
        title: 'Regularisation techniques',
        detail: 'Advanced Machine Learning · Lesson 15 of 16',
        route: DASHBOARD_NAV_ROUTES.courses,
        actionLabel: 'Continue',
      },
      {
        id: 'demo-plan-2',
        icon: 'replay',
        title: 'Review gradient descent',
        detail: 'You missed 3 questions on this topic',
        route: DASHBOARD_NAV_ROUTES.courses,
        actionLabel: 'Review',
      },
      {
        id: 'demo-plan-3',
        icon: 'quiz',
        title: 'Module 4 quiz',
        detail: 'Check your understanding before moving on',
        route: DASHBOARD_NAV_ROUTES.assessments,
        actionLabel: 'Start',
      },
    ],
    statTiles: [
      {
        id: 'enrolled',
        label: 'Enrolled courses',
        value: '4',
        delta: { text: '+1 this month', positive: true },
        icon: 'menu_book',
        color: 'blue',
      },
      {
        id: 'hours',
        label: 'Learning hours',
        value: '12.5h',
        delta: { text: '+20%', positive: true },
        icon: 'schedule',
        color: 'violet',
      },
      {
        id: 'score',
        label: 'Avg. score',
        value: '81%',
        delta: { text: '+4%', positive: true },
        icon: 'emoji_events',
        color: 'amber',
      },
      {
        id: 'streak',
        label: 'Day streak',
        value: '12',
        delta: { text: 'Keep it up!', positive: true },
        icon: 'local_fire_department',
        color: 'orange',
      },
    ],
    weeklyProgress: ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'].map((dayLabel, index) => ({
      dayLabel,
      percent: [52, 55, 57, 57, 60, 63, 65][index],
    })),
    topics: [
      { id: 'demo-topic-1', label: 'Gradient descent', percent: 62, color: 'violet' },
      { id: 'demo-topic-2', label: 'Regularisation', percent: 68, color: 'blue' },
      { id: 'demo-topic-3', label: 'Model evaluation', percent: 74, color: 'green' },
    ],
    upcoming: [
      {
        id: 'demo-live',
        kind: 'live-class',
        title: 'Deep learning Q&A',
        detail: 'Live session with your instructor',
        startsAt: inMinutes(135),
        endsAt: inMinutes(195),
        isLive: false,
        route: DASHBOARD_NAV_ROUTES.liveClasses,
        actionLabel: 'Join classroom',
      },
      {
        id: 'demo-assessment',
        kind: 'assessment',
        title: 'Mid-term: Data structures',
        detail: 'Pass mark 70%',
        startsAt: null,
        endsAt: null,
        isLive: false,
        route: DASHBOARD_NAV_ROUTES.assessments,
        actionLabel: 'Take assessment',
      },
    ],
  };
}
