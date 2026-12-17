import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LearningTeacherComponent } from './learning-teacher.component';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import {
  ILearningHistory,
  ITeacherRoster,
} from '@shared-services/api-service/learning-history-api.service';

describe('LearningTeacherComponent', () => {
  const roster$ = new BehaviorSubject<ITeacherRoster | null>(null);
  const history$ = new BehaviorSubject<ILearningHistory | null>(null);
  let loadRoster: Mock;
  let load: Mock;

  const roster: ITeacherRoster = {
    teacherId: 't1',
    students: [
      {
        studentId: 's1',
        assigned: true,
        coursesEnrolled: 2,
        coursesCompleted: 1,
        averageCompletion: 75,
        certificates: 1,
        lastEnrolledAt: null,
      },
      {
        studentId: 's2',
        assigned: false,
        coursesEnrolled: 1,
        coursesCompleted: 0,
        averageCompletion: 20,
        certificates: 0,
        lastEnrolledAt: null,
      },
    ],
    teaching: {
      sessionsHosted: 2,
      courses: [
        { courseId: 'c1', title: 'Python for data science', chapters: 3, lessons: 9, students: 2 },
      ],
      sessions: [
        {
          id: 'l1',
          title: 'Applied transformer lab',
          courseTitle: 'Python for data science',
          scheduledStart: '2026-12-10T11:00:00Z',
          status: 'ended',
          attendees: 74,
          hasReplay: true,
        },
        {
          id: 'l2',
          title: 'Backprop Q&A',
          courseTitle: null,
          scheduledStart: '2026-12-06T11:00:00Z',
          status: 'ended',
          attendees: 1,
          hasReplay: false,
        },
        {
          id: 'l3',
          title: 'Week 5',
          courseTitle: null,
          scheduledStart: '2027-01-02T11:00:00Z',
          status: 'scheduled',
          attendees: 0,
          hasReplay: false,
        },
      ],
    },
    stats: { students: 2, averageCompletion: 48, coursesCompleted: 1, certificates: 1 },
  };

  const studentHistory = {
    courses: [
      {
        courseId: 'c1',
        courseTitle: 'Python for data science',
        totalLessons: 10,
        completedLessons: 6,
        completionPercent: 60,
        completed: false,
      },
    ],
    assessments: [
      {
        attemptId: 'a1',
        assessmentTitle: 'SQL joins',
        courseId: 'c1',
        courseTitle: 'Python for data science',
        status: 'graded',
        scorePercent: 88,
        passed: true,
      },
    ],
    certificates: [],
    stats: {
      coursesEnrolled: 1,
      coursesCompleted: 0,
      assessmentsTaken: 1,
      assessmentsPassed: 1,
      averageScorePercent: 88,
      certificatesEarned: 0,
    },
    timeline: [],
    scope: 'teacher',
  } as unknown as ILearningHistory;

  async function create(role: string, params: Record<string, string> = {}) {
    loadRoster = vi.fn();
    load = vi.fn();
    TestBed.configureTestingModule({
      imports: [LearningTeacherComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(params) } },
        },
        {
          provide: LearningHistoryFacade,
          useValue: {
            loadRoster,
            load,
            roster$,
            rosterLoading$: new BehaviorSubject(false),
            rosterError$: new BehaviorSubject(null),
            history$,
            loading$: new BehaviorSubject(false),
            error$: new BehaviorSubject(null),
          },
        },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { id: role === 'teacher' ? 't1' : 'org1', role } },
        },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        {
          provide: RosterDisplayService,
          useValue: {
            loadStudents: () =>
              Promise.resolve([
                { id: 's1', firstName: 'Maya', lastName: 'Lin' },
                { id: 's2', name: 'Sam Roe' },
              ]),
            loadTeachers: () =>
              Promise.resolve([{ id: 't1', firstName: 'Ada', lastName: 'Byron' }]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(LearningTeacherComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const clickButton = (el: HTMLElement, label: string) =>
    (
      Array.from(el.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(label)
      ) as HTMLButtonElement
    ).click();

  beforeEach(() => {
    roster$.next(null);
    history$.next(null);
  });

  it('shows a teacher their own live sessions, replays and courses without a teacher id in the route', async () => {
    const fixture = await create('teacher');
    expect(loadRoster).toHaveBeenCalledWith('t1');

    roster$.next(roster);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const sessions = el.querySelectorAll('[data-testid="teacher-session"]');
    const courses = el.querySelectorAll('[data-testid="teacher-course"]');

    expect(el.querySelector('h1')?.textContent).toContain('My teaching dashboard');
    expect(el.textContent).toContain('Live sessions hosted');
    expect(el.textContent).toContain('1 upcoming');
    expect(sessions.length).toBe(3);
    expect(sessions[0].textContent).toContain('74 attendees');
    expect(sessions[0].textContent).toContain('Replay published');
    expect(sessions[1].textContent).toContain('1 attendee');
    expect(sessions[1].textContent).toContain('No replay');
    expect(sessions[2].textContent).toContain('Scheduled');
    expect(courses.length).toBe(1);
    expect(courses[0].textContent).toContain('3 chapters · 9 lessons · 2 students');
  });

  it('previews a student in place with their courses, grades and standing', async () => {
    const fixture = await create('teacher');
    roster$.next(roster);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    clickButton(el, 'Student’s perspective');
    history$.next(studentHistory);
    fixture.detectChanges();

    expect(load).toHaveBeenCalledWith('s1');
    expect(el.textContent).toContain('Student perspective mode');
    expect(el.textContent).toContain('Previewing courses as Maya Lin (60% progress)');
    expect(el.querySelector('[data-testid="preview-course"]')?.textContent).toContain(
      '6 of 10 lessons · 60% complete'
    );
    expect(el.querySelector('[data-testid="preview-grade"]')?.textContent).toContain('88%');
    expect(el.textContent).toContain('On track for completion');
    expect(el.querySelector('a[href="/insights/students/s1?teacher=t1"]')?.textContent).toContain(
      'Open full dashboard'
    );
  });

  it('switches student and exits back to the teaching history', async () => {
    const fixture = await create('teacher');
    roster$.next(roster);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    clickButton(el, 'Preview as student');
    fixture.detectChanges();
    clickButton(el, 'Sam Roe');
    expect(load).toHaveBeenCalledWith('s2');

    clickButton(el, 'Exit student view');
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="teacher-session"]').length).toBe(3);
  });

  it('offers a teacher their own learning history, but not an org admin viewing them', async () => {
    const own = await create('teacher');
    roster$.next(roster);
    own.detectChanges();
    expect(
      (own.nativeElement as HTMLElement).querySelector('a[href="/insights/me"]')?.textContent
    ).toContain('My learning history');

    TestBed.resetTestingModule();
    const org = await create('organization', { teacherId: 't1' });
    roster$.next(roster);
    org.detectChanges();
    expect((org.nativeElement as HTMLElement).querySelector('a[href="/insights/me"]')).toBeNull();
  });

  it('names the teacher for an organization admin and links back to the overview', async () => {
    const fixture = await create('organization', { teacherId: 't1' });
    expect(loadRoster).toHaveBeenCalledWith('t1');
    roster$.next(roster);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('h1')?.textContent).toContain('Ada Byron · Instructor');
    expect(
      el.querySelector('a[aria-label="Back to organization overview"]')?.getAttribute('href')
    ).toBe('/insights/organization');
  });
});
