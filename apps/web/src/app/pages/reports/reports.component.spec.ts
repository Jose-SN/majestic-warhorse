import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { flushPromises } from '@web-testing/flush';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { ReportsComponent } from './reports.component';
import { ReportingFacade } from '@shared-services/store/reporting/reporting.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { ICourseReport } from '@shared-services/api-service/reporting-api.service';

describe('ReportsComponent', () => {
  const report$ = new BehaviorSubject<ICourseReport | null>(null);
  let load: Mock;
  let navigate: Mock;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const course = (id: string, title: string, createdBy: string, over: object = {}) => ({
    courseId: id,
    courseTitle: title,
    status: 'published',
    createdBy,
    organizationId: 'org1',
    enrolledCount: 10,
    certificatesIssued: 2,
    assessmentCount: 3,
    gradedAttempts: 8,
    avgScorePercent: 80,
    passRatePercent: 90,
    ...over,
  });
  const orgReport: ICourseReport = {
    summary: {
      totalCourses: 2,
      publishedCourses: 1,
      totalEnrolments: 20,
      totalCertificates: 4,
      totalGradedAttempts: 16,
      averageScorePercent: 80,
      passRatePercent: 90,
    },
    courses: [
      course('c1', 'Everyday digital skills', 't1'),
      course('c2', 'Python for data science', 't2', { status: 'draft', gradedAttempts: 0 }),
    ],
    followUps: [
      {
        studentId: 's1',
        avgScorePercent: 48,
        attempts: 2,
        weakestAssessment: 'Python quiz 3',
        courseTitle: 'Python',
      },
    ],
    topAssessment: {
      assessmentId: 'a1',
      title: 'Backpropagation checkpoint',
      courseTitle: 'AI',
      gradedAttempts: 124,
      avgScorePercent: 91.4,
      passRatePercent: 96,
    },
  };

  function create(role: string, teacherId?: string) {
    load = vi.fn();
    paramMap$ = new BehaviorSubject(convertToParamMap(teacherId ? { teacherId } : {}));
    TestBed.configureTestingModule({
      imports: [ReportsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$ } },
        {
          provide: ReportingFacade,
          useValue: {
            load,
            report$,
            loading$: new BehaviorSubject(false),
            error$: new BehaviorSubject(null),
          },
        },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        { provide: CommonService, useValue: { loginedUserInfo: { id: 'me', role } } },
        {
          provide: RosterDisplayService,
          useValue: {
            loadTeachers: () =>
              Promise.resolve([
                { id: 't1', firstName: 'Elena', lastName: 'Vance' },
                { id: 't2', firstName: 'Marcus', lastName: 'Chen' },
                { id: 't3', firstName: 'Jose', lastName: 'SN' },
              ]),
            loadStudents: () =>
              Promise.resolve([{ id: 's1', firstName: 'Liam', lastName: 'Patel' }]),
          },
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ReportsComponent);
    fixture.detectChanges();
    return fixture;
  }
  const settle = async (f: { whenStable(): Promise<unknown>; detectChanges(): void }) => {
    await f.whenStable();
    await flushPromises();
    f.detectChanges();
  };
  const root = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const q = (
    f: {
      nativeElement: HTMLElement;
    },
    sel: string
  ) => root(f).querySelector(sel);
  const all = (
    f: {
      nativeElement: HTMLElement;
    },
    sel: string
  ) => Array.from(root(f).querySelectorAll(sel));

  beforeEach(() => report$.next(null));

  describe('as an organization', () => {
    it('loads the whole-organization report', () => {
      create('organization');
      expect(load).toHaveBeenCalledWith(undefined);
    });

    it('shows six KPIs, the follow-up students, the top assessment and the course table', async () => {
      report$.next(orgReport);
      const f = create('organization');
      await settle(f);
      expect(all(f, '[data-testid="kpi"]').length).toBe(6);
      expect(q(f, '[data-testid="follow-up"]')?.textContent).toContain('Liam Patel');
      expect(q(f, '[data-testid="follow-up"]')?.textContent).toContain(
        'Python quiz 3 · 48% (2 attempts)'
      );
      expect(q(f, '[data-testid="top-assessment"]')?.textContent).toContain(
        'Backpropagation checkpoint'
      );
      expect(all(f, '[data-testid="course-row"]').length).toBe(2);
      expect(q(f, '[data-testid="impersonation-banner"]')).toBeNull();
    });

    it('derives the KPI hints from the summary', async () => {
      report$.next(orgReport);
      const f = create('organization');
      await settle(f);
      const text = root(f).textContent ?? '';
      expect(text).toContain('1 unpublished');
      expect(text).toContain('20% of enrolments');
      expect(text).toContain('16 graded attempts');
    });

    it('lists every teacher with their courses and opens one report', async () => {
      report$.next(orgReport);
      const f = create('organization');
      await settle(f);
      const cards = all(f, '[data-testid="teacher-card"]');
      expect(cards.length).toBe(3);
      expect(cards[0].textContent).toContain('Elena Vance');
      expect(cards[0].textContent).toContain('1 course · 10 enrolled');
      expect(cards[2].textContent).toContain('0 courses');
      (cards[1].querySelector('button') as HTMLButtonElement).click();
      expect(navigate).toHaveBeenCalledWith(['/reports/teacher/t2']);
    });

    it('shows a dash instead of a score for a course with no graded attempts', async () => {
      report$.next(orgReport);
      const f = create('organization');
      await settle(f);
      const draftRow = all(f, '[data-testid="course-row"]')[1];
      expect(draftRow.textContent).toContain('—');
      expect(draftRow.textContent).not.toContain('80%');
    });
  });

  describe('as an organization viewing one teacher', () => {
    const teacherReport: ICourseReport = {
      ...orgReport,
      followUps: undefined,
      topAssessment: undefined,
      courses: [orgReport.courses[0]],
    };

    it('asks for that teacher’s report', () => {
      create('organization', 't1');
      expect(load).toHaveBeenCalledWith('t1');
    });

    it('shows the impersonation banner and the teacher layout without the org extras', async () => {
      report$.next(teacherReport);
      const f = create('organization', 't1');
      await settle(f);
      expect(q(f, '[data-testid="impersonation-banner"]')?.textContent).toContain(
        'Viewing teacher report as Elena Vance'
      );
      expect(root(f).textContent).toContain('Elena Vance: course and assessment report');
      expect(q(f, '[data-testid="follow-up"]')).toBeNull();
      expect(q(f, '[data-testid="teacher-card"]')).toBeNull();
      expect(all(f, '[data-testid="kpi"]').length).toBe(6);
    });

    it('switches teacher from the banner', async () => {
      report$.next(teacherReport);
      const f = create('organization', 't1');
      await settle(f);
      const select = q(f, '#teacher-switcher') as HTMLSelectElement;
      select.value = 't2';
      select.dispatchEvent(new Event('change'));
      expect(navigate).toHaveBeenCalledWith(['/reports/teacher/t2']);
    });

    it('offers a way out of the impersonation', async () => {
      report$.next(teacherReport);
      const f = create('organization', 't1');
      await settle(f);
      const exit = all(f, 'a').find((a) => a.textContent?.includes('Exit impersonation'));
      expect(exit?.getAttribute('href')).toBe('/reports');
    });

    it('reloads when the teacher in the address changes', async () => {
      const f = create('organization', 't1');
      paramMap$.next(convertToParamMap({ teacherId: 't2' }));
      await settle(f);
      expect(load).toHaveBeenCalledWith('t2');
    });
  });

  describe('as a teacher', () => {
    it('loads their own report and shows the teacher layout', async () => {
      report$.next({ ...orgReport, followUps: undefined, topAssessment: undefined });
      const f = create('teacher');
      await settle(f);
      expect(load).toHaveBeenCalledWith(undefined);
      expect(root(f).textContent).toContain('Course and assessment report');
      expect(q(f, '[data-testid="impersonation-banner"]')).toBeNull();
      expect(q(f, '[data-testid="teacher-card"]')).toBeNull();
      expect(all(f, '[data-testid="kpi"]').length).toBe(6);
    });

    it('is sent back to their own report when opening another teacher’s address', () => {
      create('teacher', 't2');
      expect(navigate).toHaveBeenCalledWith(['/reports'], { replaceUrl: true });
      expect(load).not.toHaveBeenCalled();
    });
  });
});
