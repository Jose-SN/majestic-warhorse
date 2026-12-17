import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LearningOrgComponent } from './learning-org.component';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import {
  IOrgOverview,
  ITeacherRoster,
} from '@shared-services/api-service/learning-history-api.service';

describe('LearningOrgComponent', () => {
  const overview$ = new BehaviorSubject<IOrgOverview | null>(null);
  const roster$ = new BehaviorSubject<ITeacherRoster | null>(null);
  let loadOrgOverview: Mock;
  let loadRoster: Mock;
  let router: Router;

  const overview: IOrgOverview = {
    organizationId: 'org1',
    teachers: [
      { teacherId: 't1', courses: 3, students: 4, averageCompletion: 62, sessionsHosted: 5 },
      { teacherId: 't2', courses: 1, students: 0, averageCompletion: 0, sessionsHosted: 0 },
    ],
    students: [
      {
        studentId: 's1',
        coursesEnrolled: 2,
        coursesCompleted: 1,
        averageCompletion: 80,
        averageScorePercent: 92,
        attempts: 3,
        certificates: 1,
      },
      {
        studentId: 's2',
        coursesEnrolled: 1,
        coursesCompleted: 0,
        averageCompletion: 30,
        averageScorePercent: 54,
        attempts: 2,
        certificates: 0,
      },
      {
        studentId: 's3',
        coursesEnrolled: 0,
        coursesCompleted: 0,
        averageCompletion: 0,
        averageScorePercent: null,
        attempts: 0,
        certificates: 0,
      },
    ],
    stats: { teachers: 2, students: 3, averageCompletion: 55, averageScorePercent: 73 },
  };

  const roster: ITeacherRoster = {
    teacherId: 't1',
    students: [],
    teaching: {
      sessionsHosted: 1,
      courses: [
        { courseId: 'c1', title: 'Python for data science', chapters: 3, lessons: 9, students: 2 },
      ],
      sessions: [
        {
          id: 'l1',
          title: 'Applied transformer lab',
          courseTitle: null,
          scheduledStart: '2027-01-02T11:00:00Z',
          status: 'scheduled',
          attendees: 0,
          hasReplay: false,
        },
        {
          id: 'l2',
          title: 'Past class',
          courseTitle: null,
          scheduledStart: '2026-12-02T11:00:00Z',
          status: 'ended',
          attendees: 9,
          hasReplay: true,
        },
      ],
    },
    stats: { students: 4, averageCompletion: 62, coursesCompleted: 1, certificates: 2 },
  };

  async function create(role: string) {
    loadOrgOverview = vi.fn();
    loadRoster = vi.fn();
    TestBed.configureTestingModule({
      imports: [LearningOrgComponent],
      providers: [
        provideRouter([]),
        {
          provide: LearningHistoryFacade,
          useValue: {
            loadOrgOverview,
            loadRoster,
            orgOverview$: overview$,
            orgOverviewLoading$: new BehaviorSubject(false),
            orgOverviewError$: new BehaviorSubject(null),
            roster$,
            rosterLoading$: new BehaviorSubject(false),
            rosterError$: new BehaviorSubject(null),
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
                { id: 's2', name: 'Aiden Brooks' },
                { id: 's3', name: 'Sam Roe' },
              ]),
            loadTeachers: () =>
              Promise.resolve([
                { id: 't1', firstName: 'Ada', lastName: 'Byron' },
                { id: 't2', name: 'Grace Hopper' },
              ]),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LearningOrgComponent);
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
    overview$.next(null);
    roster$.next(null);
  });

  it('loads the overview and shows the four organization figures', async () => {
    const fixture = await create('organization');
    expect(loadOrgOverview).toHaveBeenCalled();

    overview$.next(overview);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Active teachers');
    expect(text).toContain('Enrolled students');
    expect(text).toContain('55%');
    expect(text).toContain('73%');
  });

  it('opens on teachers performance with each teacher’s numbers and a totals card', async () => {
    const fixture = await create('organization');
    overview$.next(overview);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const rows = el.querySelectorAll('[data-testid="org-teacher"]');

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Ada Byron');
    expect(rows[0].textContent).toContain('3 courses · 4 students');
    expect(rows[0].textContent).toContain('5 live sessions');
    expect(rows[0].textContent).toContain('62% completion');
    expect(el.textContent).toContain('At a glance');
  });

  it('flags students below 60% as at risk on the students tab', async () => {
    const fixture = await create('organization');
    overview$.next(overview);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    clickButton(el, 'Students performance');
    fixture.detectChanges();
    const rows = el.querySelectorAll('[data-testid="org-student"]');

    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('92% · Strong');
    expect(rows[1].textContent).toContain('54% · At risk');
    expect(rows[2].textContent).toContain('Not enrolled');
    expect(rows[0].querySelector('a')?.getAttribute('href')).toBe('/insights/students/s1');
    expect(el.textContent).toContain('1 need support');
    expect(el.textContent).toContain('Progress spread');
  });

  it('shows a teacher’s workspace in place when "View perspective" is pressed', async () => {
    const fixture = await create('organization');
    overview$.next(overview);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (
      el
        .querySelectorAll('[data-testid="org-teacher"]')[0]
        .querySelector('button') as HTMLButtonElement
    ).click();
    roster$.next(roster);
    fixture.detectChanges();

    expect(loadRoster).toHaveBeenCalledWith('t1');
    expect(el.textContent).toContain('Teacher perspective mode');
    expect(el.textContent).toContain('Viewing workspace as Ada Byron');
    expect(el.querySelectorAll('[data-testid="persp-session"]').length).toBe(1);
    expect(el.querySelector('[data-testid="persp-session"]')?.textContent).toContain(
      'Applied transformer lab'
    );
    expect(el.querySelector('[data-testid="persp-course"]')?.textContent).toContain(
      '3 chapters · 9 lessons · 2 students'
    );
    expect(el.querySelector('a[href="/insights/teachers/t1"]')?.textContent).toContain(
      'Open full dashboard'
    );

    clickButton(el, 'Back to org view');
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="org-teacher"]').length).toBe(2);
  });

  it('inspects the first teacher when the perspective tab is opened directly', async () => {
    const fixture = await create('organization');
    overview$.next(overview);
    fixture.detectChanges();

    clickButton(fixture.nativeElement, 'Teacher’s perspective');
    expect(loadRoster).toHaveBeenCalledWith('t1');
  });

  it('sends a teacher away to their own dashboard without loading the overview', async () => {
    await create('teacher');
    expect(loadOrgOverview).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/insights', 'teachers'], { replaceUrl: true });
  });
});
