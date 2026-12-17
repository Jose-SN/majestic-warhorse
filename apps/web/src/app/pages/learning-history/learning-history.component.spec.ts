import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { LearningHistoryComponent } from './learning-history.component';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { ILearningHistory } from '@shared-services/api-service/learning-history-api.service';

describe('LearningHistoryComponent', () => {
  const history$ = new BehaviorSubject<ILearningHistory | null>(null);
  let facade: {
    load: Mock;
  };
  let router: Router;

  const sample: ILearningHistory = {
    courses: [
      {
        courseId: 'c1',
        courseTitle: 'Python for data science',
        totalLessons: 10,
        completedLessons: 6,
        completionPercent: 60,
        completed: false,
      },
      {
        courseId: 'c2',
        courseTitle: 'Everyday digital skills',
        totalLessons: 4,
        completedLessons: 4,
        completionPercent: 100,
        completed: true,
      },
    ],
    assessments: [
      {
        attemptId: 'a1',
        assessmentTitle: 'SQL joins check',
        courseId: 'c1',
        courseTitle: 'Python for data science',
        status: 'graded',
        scorePercent: 92,
        passed: true,
      },
      {
        attemptId: 'a2',
        assessmentTitle: 'Linear algebra diagnostic',
        courseId: 'c1',
        courseTitle: null,
        status: 'graded',
        scorePercent: 64,
        passed: false,
      },
    ],
    certificates: [
      {
        id: 'x1',
        courseId: 'c2',
        courseTitle: 'Everyday digital skills',
        serial: 'CERT-1',
        issuedAt: '2026-12-08',
      },
    ],
    stats: {
      coursesEnrolled: 2,
      coursesCompleted: 1,
      assessmentsTaken: 2,
      assessmentsPassed: 1,
      averageScorePercent: 78,
      certificatesEarned: 1,
    },
    timeline: [{ type: 'certificate', at: '2026-12-08T10:00:00Z', title: 'Certificate earned' }],
  };

  function create(
    role: string,
    params: Record<string, string> = {},
    query: Record<string, string> = {},
    data: Record<string, unknown> = {}
  ) {
    facade = { load: vi.fn() };
    TestBed.configureTestingModule({
      imports: [LearningHistoryComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(params),
              queryParamMap: convertToParamMap(query),
              data,
            },
          },
        },
        {
          provide: LearningHistoryFacade,
          useValue: {
            ...facade,
            history$,
            loading$: new BehaviorSubject(false),
            error$: new BehaviorSubject(null),
          },
        },
        { provide: CommonService, useValue: { loginedUserInfo: { id: 'me', role } } },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        {
          provide: RosterDisplayService,
          useValue: {
            loadStudents: () => Promise.resolve([{ id: 's1', firstName: 'Maya', lastName: 'Lin' }]),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LearningHistoryComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => history$.next(null));

  it('loads the learner’s own history', () => {
    create('student');
    expect(facade.load).toHaveBeenCalledWith('me');
  });

  it('sends a teacher to their roster and an organisation to its teacher list', () => {
    create('teacher');
    expect(router.navigate).toHaveBeenCalledWith(['/insights', 'teachers'], { replaceUrl: true });
    expect(facade.load).not.toHaveBeenCalled();

    TestBed.resetTestingModule();
    create('organization');
    expect(router.navigate).toHaveBeenCalledWith(['/insights', 'organization'], {
      replaceUrl: true,
    });
  });

  it('lets a teacher read their own learner history on the own-history route, with a way back', () => {
    const fixture = create('teacher', {}, {}, { own: true });
    history$.next(sample);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(facade.load).toHaveBeenCalledWith('me');
    expect(router.navigate).not.toHaveBeenCalled();
    expect(el.querySelector('h1')?.textContent).toContain('Learning history');
    expect(el.querySelector('a[aria-label="Back to dashboard"]')?.getAttribute('href')).toBe(
      '/insights'
    );
  });

  it('loads a student opened from a roster and links back to it', async () => {
    const fixture = create('teacher', { studentId: 's1' }, { teacher: 't1' });
    expect(facade.load).toHaveBeenCalledWith('s1');

    await fixture.whenStable();
    history$.next({ ...sample, scope: 'teacher' });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('h1')?.textContent).toContain('Maya Lin’s learning history');
    expect(el.textContent).toContain('Your courses only');
    expect(el.querySelector('a[aria-label="Back to students"]')?.getAttribute('href')).toBe(
      '/insights/teachers/t1'
    );
    expect(el.textContent).not.toContain('Resume');
  });

  it('shows stats, progress, results and certificates from the history', () => {
    const fixture = create('student');
    history$.next(sample);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Python for data science');
    expect(text).toContain('1/2');
    expect(text).toContain('92% · Passed');
    expect(text).toContain('64% · Review');
    expect(text).toContain('CERT-1');
    expect(text).toContain('Resume');
    expect(text).not.toContain('Your courses only');
  });
});
