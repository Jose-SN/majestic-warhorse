import { ChapterDetail, ICourseList } from 'src/app/pages/courses/modal/course-list';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { IAiLearnerInsights } from 'src/app/services/api-service/ai-learning-api.service';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import {
  ILearningAssessmentAttempt,
  ILearningCourseProgress,
  ILearningHistory,
} from 'src/app/services/api-service/learning-history-api.service';
import {
  DashboardCourseCard,
  buildCourseActivity,
  buildDailyGoals,
  buildLearnerStatTiles,
  buildTopicsToPractice,
  buildWeeklyProgress,
  formatActivityTime,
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
    fileDetails: fileIds.map(
      (fileId) => ({ id: fileId, parentId: id }) as ChapterDetail['fileDetails'][number]
    ),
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
            {
              order: 1,
              action: 'continue_lesson',
              label: 'Loops',
              reason: 'Next lesson',
              refId: 'ch2',
            },
            {
              order: 2,
              action: 'take_assessment',
              label: 'Quiz 1',
              reason: 'Not attempted',
              refId: 'a1',
            },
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
          card({
            id: 'a',
            title: 'A',
            state: 'in-progress',
            lessonsCompleted: 2,
            lessonsTotal: 5,
            nextLessonTitle: 'Third',
          }),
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
          {
            assessmentId: 'a1',
            title: 'Quiz',
            passMarkPercent: 70,
            attempts: 1,
            bestPercent: 50,
            latestPercent: 50,
            passed: false,
          },
          {
            assessmentId: 'a2',
            title: 'Passed',
            passMarkPercent: 70,
            attempts: 1,
            bestPercent: 90,
            latestPercent: 90,
            passed: true,
          },
        ],
      }),
      now
    );

    expect(items.map((i) => i.id)).toEqual(['live-soon', 'live-later', 'assessment-a1']);
    expect(items[2].actionLabel).toBe('Retake assessment');
    expect(items[0].endsAt).toBeNull();
    expect(items[2].endsAt).toBeNull();
  });

  it('carries a live class end time for the activity time label', () => {
    const now = Date.parse('2026-12-08T10:00:00Z');
    const [item] = buildUpcoming(
      [
        {
          id: 'x',
          courseId: 'c',
          title: 'x',
          scheduledStart: '2026-12-08T11:00:00Z',
          scheduledEnd: '2026-12-08T12:00:00Z',
          status: 'scheduled',
          provider: 'jitsi',
        },
      ],
      null,
      now
    );
    expect(item.endsAt).toBe('2026-12-08T12:00:00Z');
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

describe('dashboard redesign builders', () => {
  /** Tuesday 8 Dec 2026, 09:00 local. */
  const now = new Date(2026, 11, 8, 9, 0).getTime();
  const daysAgo = (days: number) => new Date(now - days * 86400000).toISOString();

  function history(overrides: Partial<ILearningHistory> = {}): ILearningHistory {
    return {
      courses: [],
      assessments: [],
      certificates: [],
      timeline: [],
      stats: {
        coursesEnrolled: 0,
        coursesCompleted: 0,
        assessmentsTaken: 0,
        assessmentsPassed: 0,
        averageScorePercent: 0,
        certificatesEarned: 0,
      },
      ...overrides,
    };
  }

  function enrolledCourse(id: string, enrolledAt?: string): ILearningCourseProgress {
    return {
      courseId: id,
      courseTitle: id,
      enrolledAt,
      totalLessons: 4,
      completedLessons: 0,
      completionPercent: 0,
      completed: false,
    };
  }

  function attempt(
    id: string,
    scorePercent: number | null,
    submittedAt: string | null
  ): ILearningAssessmentAttempt {
    return {
      attemptId: id,
      assessmentTitle: id,
      courseId: null,
      courseTitle: null,
      status: 'submitted',
      scorePercent,
      passed: null,
      submittedAt,
    };
  }

  describe('buildLearnerStatTiles', () => {
    const tile = (tiles: ReturnType<typeof buildLearnerStatTiles>, id: string) =>
      tiles.find((t) => t.id === id)!;

    it('returns the four tiles in mockup order', () => {
      expect(buildLearnerStatTiles(history(), now).map((t) => t.id)).toEqual([
        'enrolled',
        'hours',
        'score',
        'streak',
      ]);
    });

    it('counts enrolments this calendar month', () => {
      const tiles = buildLearnerStatTiles(
        history({
          courses: [
            enrolledCourse('a', daysAgo(2)),
            enrolledCourse('b', daysAgo(6)),
            enrolledCourse('c', daysAgo(20)),
          ],
        }),
        now
      );
      expect(tile(tiles, 'enrolled').value).toBe('3');
      expect(tile(tiles, 'enrolled').delta).toEqual({ text: '+2 this month', positive: true });
    });

    it('omits the enrolment delta when nothing was enrolled this month or dates are bad', () => {
      const tiles = buildLearnerStatTiles(
        history({
          courses: [
            enrolledCourse('a', daysAgo(20)),
            enrolledCourse('b', 'not-a-date'),
            enrolledCourse('c'),
          ],
        }),
        now
      );
      expect(tile(tiles, 'enrolled').delta).toBeNull();
    });

    it('marks learning hours and day streak as not tracked', () => {
      const tiles = buildLearnerStatTiles(history(), now);
      expect(tile(tiles, 'hours').value).toBeNull();
      expect(tile(tiles, 'streak').value).toBeNull();
    });

    it('shows the rounded average score and its change against the previous 30 days', () => {
      const tiles = buildLearnerStatTiles(
        history({
          stats: { ...history().stats, averageScorePercent: 81.6 },
          assessments: [
            attempt('a', 78, daysAgo(5)),
            attempt('b', 82, daysAgo(10)),
            attempt('c', 75, daysAgo(40)),
            attempt('d', null, daysAgo(3)),
            attempt('e', 10, 'bad-date'),
          ],
        }),
        now
      );
      expect(tile(tiles, 'score').value).toBe('82%');
      expect(tile(tiles, 'score').delta).toEqual({ text: '+5%', positive: true });
    });

    it('reports a drop as a negative delta', () => {
      const tiles = buildLearnerStatTiles(
        history({ assessments: [attempt('a', 60, daysAgo(5)), attempt('b', 70, daysAgo(45))] }),
        now
      );
      expect(tile(tiles, 'score').delta).toEqual({ text: '-10%', positive: false });
    });

    it('omits the score delta unless both windows have attempts', () => {
      const tiles = buildLearnerStatTiles(
        history({ assessments: [attempt('a', 78, daysAgo(5))] }),
        now
      );
      expect(tile(tiles, 'score').delta).toBeNull();
    });

    it('shows no average score before any assessment is scored', () => {
      const tiles = buildLearnerStatTiles(
        history({ assessments: [attempt('a', null, daysAgo(3))] }),
        now
      );
      expect(tile(tiles, 'score').value).toBe('–');
    });

    it('handles a missing history', () => {
      const tiles = buildLearnerStatTiles(null, now);
      expect(tile(tiles, 'enrolled').value).toBe('–');
      expect(tile(tiles, 'score').value).toBe('–');
      expect(tiles.every((t) => t.delta === null)).toBe(true);
    });
  });

  describe('buildWeeklyProgress', () => {
    const course = {
      id: 'course-1',
      chapterDetails: [
        chapter('ch1', 'One', 1, ['f1']),
        chapter('ch2', 'Two', 2, ['f2']),
        chapter('ch3', 'Three', 3, ['f3']),
        chapter('ch4', 'Four', 4, ['f4']),
      ],
    } as unknown as ICourseList;
    const at = (fileId: string, percentage: number, when?: Date): ICourseStatus => ({
      ...done(fileId),
      percentage,
      modification_date: when?.toISOString(),
    });

    it('returns seven days ending today', () => {
      expect(buildWeeklyProgress([], [course], now).map((p) => p.dayLabel)).toEqual([
        'Wed',
        'Thu',
        'Fri',
        'Sat',
        'Sun',
        'Mon',
        'Tue',
      ]);
    });

    it('accumulates completed lessons by the day they were finished', () => {
      const statuses = [
        at('f1', 100, new Date(2026, 11, 3, 10)),
        at('f2', 100, new Date(2026, 11, 8, 8)),
        at('f3', 60, new Date(2026, 11, 4, 10)),
        at('f4', 100),
      ];
      expect(buildWeeklyProgress(statuses, [course], now).map((p) => p.percent)).toEqual([
        0, 25, 25, 25, 25, 25, 50,
      ]);
    });

    it('returns zeros when there are no lessons', () => {
      expect(buildWeeklyProgress([], [], now).map((p) => p.percent)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    });
  });

  describe('buildTopicsToPractice', () => {
    const assessment = (id: string, latestPercent: number | null) => ({
      assessmentId: id,
      title: `Topic ${id}`,
      passMarkPercent: 70,
      attempts: latestPercent == null ? 0 : 1,
      bestPercent: latestPercent,
      latestPercent,
      passed: (latestPercent ?? 0) >= 70,
    });

    it('lists the three weakest attempted assessments with cycling colours', () => {
      const topics = buildTopicsToPractice(
        insights({
          assessments: [
            assessment('a', 55),
            assessment('b', 40),
            assessment('c', null),
            assessment('d', 90),
            assessment('e', 70),
          ],
        })
      );
      expect(topics).toEqual([
        { id: 'b', label: 'Topic b', percent: 40, color: 'violet' },
        { id: 'a', label: 'Topic a', percent: 55, color: 'blue' },
        { id: 'e', label: 'Topic e', percent: 70, color: 'green' },
      ]);
    });

    it('returns nothing without insights', () => {
      expect(buildTopicsToPractice(null)).toEqual([]);
    });
  });

  describe('formatActivityTime', () => {
    const local = (day: number, hour: number) => new Date(2026, 11, day, hour).toISOString();

    it('labels today with a time range', () => {
      expect(formatActivityTime(local(8, 19), local(8, 20), now)).toBe('Today • 7:00 PM – 8:00 PM');
    });

    it('labels tomorrow without an end time', () => {
      expect(formatActivityTime(local(9, 10), null, now)).toBe('Tomorrow • 10:00 AM');
    });

    it('uses weekday and date further out', () => {
      expect(formatActivityTime(local(12, 10), null, now)).toBe('Sat, Dec 12 • 10:00 AM');
    });

    it('returns an empty string for missing or bad dates', () => {
      expect(formatActivityTime(null, null, now)).toBe('');
      expect(formatActivityTime('nope', null, now)).toBe('');
    });
  });
});
