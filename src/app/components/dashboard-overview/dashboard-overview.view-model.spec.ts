import { ChapterDetail, ICourseList } from 'src/app/pages/courses/modal/course-list';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { IAiLearnerInsights } from 'src/app/services/api-service/ai-learning-api.service';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import {
  DashboardCourseCard,
  buildCourseActivity,
  buildDailyGoals,
  buildInsightSummary,
  buildLearnerMetrics,
  buildPlan,
  buildRecommendations,
  buildUpcoming,
  continueLearningCourses,
  filterCourses,
  formatStartsIn,
  pickFocusCourse,
  toCourseCard,
} from './dashboard-overview.view-model';

function chapter(id: string, title: string, position: number, fileIds: string[]): ChapterDetail {
  return {
    id,
    chapterTitle: title,
    position,
    attachments: [],
    files: [],
    creation_date: new Date(),
    modification_date: new Date(),
    completedCount: 0,
    fileDetails: fileIds.map((fileId) => ({ id: fileId, parentId: id }) as ChapterDetail['fileDetails'][number]),
  };
}

function done(fileId: string): ICourseStatus {
  return { parentId: fileId, parentType: 'file', rating: 0, createdBy: 'u1', percentage: 100 };
}

function card(overrides: Partial<DashboardCourseCard>): DashboardCourseCard {
  return {
    id: 'c',
    title: 'Course',
    imageUrl: null,
    state: 'new',
    lessonsCompleted: 0,
    lessonsTotal: 10,
    percent: 0,
    nextLessonTitle: null,
    ...overrides,
  };
}

function insights(measured: Partial<IAiLearnerInsights['measured']>): IAiLearnerInsights {
  return {
    measured: {
      kind: 'measured',
      lessonsTotal: 0,
      lessonsCompleted: 0,
      completionPercent: 0,
      assessments: [],
      knowledgeGaps: [],
      recommendations: [],
      adaptivePath: [],
      ...measured,
    },
    aiGenerated: null,
    aiStatus: 'skipped',
    notice: '',
  };
}

describe('dashboard overview view model', () => {
  describe('toCourseCard', () => {
    const course = {
      id: 'course-1',
      courseTitle: 'Python',
      courseCoverImage: '',
      chapterDetails: [
        chapter('ch2', 'Loops', 2, ['f2']),
        chapter('ch1', 'Variables', 1, ['f1']),
        chapter('ch3', 'Functions', 3, ['f3a', 'f3b']),
      ],
    } as unknown as ICourseList;

    it('counts chapters whose files are all complete and finds the next lesson by position', () => {
      const result = toCourseCard(course, [done('f1'), done('f3a')]);

      expect(result.lessonsCompleted).toBe(1);
      expect(result.lessonsTotal).toBe(3);
      expect(result.percent).toBe(33);
      expect(result.state).toBe('in-progress');
      expect(result.nextLessonTitle).toBe('Loops');
      expect(result.imageUrl).toBeNull();
    });

    it('marks a course with every chapter done as completed', () => {
      const result = toCourseCard(course, [done('f1'), done('f2'), done('f3a'), done('f3b')]);

      expect(result.state).toBe('completed');
      expect(result.percent).toBe(100);
      expect(result.nextLessonTitle).toBeNull();
    });
  });

  it('ranks in-progress courses first and skips completed ones for focus', () => {
    const cards = [
      card({ id: 'done', state: 'completed', percent: 100 }),
      card({ id: 'new', state: 'new' }),
      card({ id: 'low', state: 'in-progress', percent: 20 }),
      card({ id: 'high', state: 'in-progress', percent: 80 }),
    ];

    expect(continueLearningCourses(cards).map((c) => c.id)).toEqual(['high', 'low', 'new']);
    expect(pickFocusCourse(cards)?.id).toBe('high');
    expect(pickFocusCourse([card({ state: 'completed', percent: 100 })])).toBeNull();
  });

  it('summarises learner metrics from cards and learning stats', () => {
    const cards = [
      card({ state: 'in-progress', percent: 80, lessonsCompleted: 8, lessonsTotal: 10 }),
      card({ state: 'in-progress', percent: 40, lessonsCompleted: 2, lessonsTotal: 5 }),
    ];
    const metrics = buildLearnerMetrics(cards, {
      coursesEnrolled: 2,
      coursesCompleted: 0,
      assessmentsTaken: 3,
      assessmentsPassed: 2,
      averageScorePercent: 71.6,
      certificatesEarned: 0,
    });
    const byId = Object.fromEntries(metrics.map((m) => [m.id, m]));

    expect(byId['enrolled'].value).toBe('2');
    expect(byId['enrolled'].hint).toBe('1 near completion');
    expect(byId['lessons'].hint).toBe('of 15 · 5 left');
    expect(byId['assessments'].hint).toBe('of 3 taken · 72% avg');
    expect(byId['overall'].percent).toBe(60);
  });

  it('shows "No attempts yet" when the learner has no assessment history', () => {
    const assessments = buildLearnerMetrics([], null).find((m) => m.id === 'assessments');
    expect(assessments?.value).toBe('0');
    expect(assessments?.hint).toBe('No attempts yet');
  });

  describe('buildPlan', () => {
    it('uses the adaptive path and routes assessment steps to assessments', () => {
      const plan = buildPlan(
        [],
        insights({
          adaptivePath: [
            { order: 1, action: 'continue_lesson', label: 'Loops', reason: 'Next lesson', refId: 'ch2' },
            { order: 2, action: 'take_assessment', label: 'Quiz 1', reason: 'Not attempted', refId: 'a1' },
          ],
        }),
        'course-1'
      );

      expect(plan.map((p) => p.route)).toEqual(['/course-details/course-1', '/assessments']);
      expect(plan.map((p) => p.actionLabel)).toEqual(['Continue', 'Start']);
    });

    it('falls back to the next lesson of each unfinished course', () => {
      const plan = buildPlan(
        [
          card({ id: 'a', title: 'A', state: 'in-progress', lessonsCompleted: 2, lessonsTotal: 5, nextLessonTitle: 'Third' }),
          card({ id: 'b', state: 'completed', percent: 100 }),
        ],
        null,
        'a'
      );

      expect(plan.length).toBe(1);
      expect(plan[0].title).toBe('Third');
      expect(plan[0].detail).toBe('A · Lesson 3 of 5');
    });
  });

  it('builds an insight summary preferring failed assessments as the struggling topic', () => {
    const summary = buildInsightSummary(
      insights({
        knowledgeGaps: [
          { type: 'missed_question', label: 'Q3', detail: 'Missed', refId: 'q3' },
          { type: 'assessment_below_pass', label: 'Quiz 1', detail: '50% (pass 70%)', refId: 'a1' },
          { type: 'missed_question', label: 'Q4', detail: 'Missed', refId: 'q4' },
        ],
      }),
      card({ id: 'course-1', title: 'Python' })
    );

    expect(summary?.struggling?.label).toBe('Quiz 1');
    expect(summary?.revisionCount).toBe(2);
    expect(summary?.recommended).toBeNull();
    expect(buildInsightSummary(null, card({}))).toBeNull();
  });

  it('lists upcoming live classes by start time, dropping ended ones, then pending assessments', () => {
    const now = Date.parse('2026-12-08T10:00:00Z');
    const liveClass = (id: string, start: string, status: ILiveClass['status']): ILiveClass => ({
      id,
      courseId: 'c',
      title: id,
      scheduledStart: start,
      status,
      provider: 'jitsi',
    });

    const items = buildUpcoming(
      [
        liveClass('later', '2026-12-09T10:00:00Z', 'scheduled'),
        liveClass('past', '2026-12-07T10:00:00Z', 'scheduled'),
        liveClass('soon', '2026-12-08T11:00:00Z', 'scheduled'),
        liveClass('cancelled', '2026-12-08T12:00:00Z', 'canceled'),
      ],
      insights({
        assessments: [
          { assessmentId: 'a1', title: 'Quiz', passMarkPercent: 70, attempts: 1, bestPercent: 50, latestPercent: 50, passed: false },
          { assessmentId: 'a2', title: 'Passed', passMarkPercent: 70, attempts: 1, bestPercent: 90, latestPercent: 90, passed: true },
        ],
      }),
      now
    );

    expect(items.map((i) => i.id)).toEqual(['live-soon', 'live-later', 'assessment-a1']);
    expect(items[2].actionLabel).toBe('Retake assessment');
  });

  it('filters courses by status and search term', () => {
    const cards = [
      card({ id: 'a', title: 'Python', state: 'in-progress', percent: 50 }),
      card({ id: 'b', title: 'Design', state: 'completed', percent: 100 }),
      card({ id: 'c', title: 'Python advanced', state: 'new' }),
    ];

    expect(filterCourses(cards, 'all', '').map((c) => c.id)).toEqual(['a', 'c', 'b']);
    expect(filterCourses(cards, 'completed', '').map((c) => c.id)).toEqual(['b']);
    expect(filterCourses(cards, 'all', 'python').map((c) => c.id)).toEqual(['a', 'c']);
  });

  it('recommends courses the learner is not enrolled in, falling back to all courses', () => {
    const courses = [
      { id: 'a', courseTitle: 'A', courseDescription: 'About A', courseCoverImage: '' },
      { id: 'b', courseTitle: 'B', courseDescription: '', courseCoverImage: 'b.png' },
    ] as unknown as ICourseList[];

    expect(buildRecommendations(courses, new Set(['a'])).map((r) => r.id)).toEqual(['b']);
    expect(buildRecommendations(courses, new Set()).map((r) => r.id)).toEqual(['a', 'b']);
    expect(buildRecommendations(courses, new Set(['a', 'b'])).map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('picks the two unfinished courses closest to done as daily goals', () => {
    const goals = buildDailyGoals([
      card({ id: 'low', state: 'in-progress', percent: 10, lessonsCompleted: 1 }),
      card({ id: 'done', state: 'completed', percent: 100 }),
      card({ id: 'high', state: 'in-progress', percent: 90, lessonsCompleted: 9 }),
      card({ id: 'new', state: 'new' }),
    ]);

    expect(goals.map((g) => g.id)).toEqual(['high', 'low']);
    expect(goals[0].detail).toBe('9 of 10 lessons complete');
  });

  it('counts courses created per day and completion for managers', () => {
    const now = new Date(2026, 11, 8, 12).getTime();
    const courses = [
      { id: 'a', creation_date: new Date(2026, 11, 8, 9) },
      { id: 'b', creation_date: new Date(2026, 11, 7, 9) },
      { id: 'c', creation_date: new Date(2026, 10, 1) },
    ] as unknown as ICourseList[];

    const activity = buildCourseActivity(
      courses,
      [card({ state: 'completed', percent: 100 }), card({}), card({}), card({})],
      now
    );

    expect(activity.days.map((d) => d.count)).toEqual([0, 0, 0, 0, 0, 1, 1]);
    expect(activity.completionPercent).toBe(25);
  });

  it('formats relative start times', () => {
    const now = Date.parse('2026-12-08T10:00:00Z');
    expect(formatStartsIn('2026-12-08T10:20:00Z', now)).toBe('in 20 min');
    expect(formatStartsIn('2026-12-08T12:15:00Z', now)).toBe('in 2h 15m');
    expect(formatStartsIn('2026-12-10T10:00:00Z', now)).toBe('in 2 days');
    expect(formatStartsIn('2026-12-08T09:00:00Z', now)).toBe('Starting now');
  });
});
