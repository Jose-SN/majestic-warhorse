import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { flushPromises } from '@web-testing/flush';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AssessmentsOverviewComponent } from './assessments-overview.component';
import { ReportingFacade } from '@shared-services/store/reporting/reporting.facade';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { IReportAssessmentRow } from '@shared-services/api-service/reporting-api.service';

describe('AssessmentsOverviewComponent', () => {
  const row = (
    id: string,
    title: string,
    over: Partial<IReportAssessmentRow> = {}
  ): IReportAssessmentRow => ({
    assessmentId: id,
    title,
    status: 'published',
    courseId: `c-${id}`,
    courseTitle: `Course ${id}`,
    courseCreatedBy: 't1',
    timeLimitSeconds: 1200,
    passMarkPercent: 70,
    questionCount: 12,
    gradedAttempts: 100,
    avgScorePercent: 89.2,
    passRatePercent: 90,
    createdAt: '2026-12-01T00:00:00Z',
    ...over,
  });
  const rows = [
    row('a1', 'Attention heads checkpoint'),
    row('a2', 'Dataframes exam', {
      courseCreatedBy: 't1',
      timeLimitSeconds: null,
      gradedAttempts: 300,
      passRatePercent: 100,
    }),
    row('a3', 'Reflections quiz', {
      courseCreatedBy: 't2',
      status: 'draft',
      gradedAttempts: 0,
      avgScorePercent: 0,
      passRatePercent: 0,
    }),
  ];

  let assessments$: BehaviorSubject<IReportAssessmentRow[] | null>;
  let loadAssessments: Mock;
  let mine: Mock;

  function create(role: string) {
    assessments$ = new BehaviorSubject<IReportAssessmentRow[] | null>(rows);
    loadAssessments = vi.fn();
    mine = vi.fn().mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [AssessmentsOverviewComponent],
      providers: [
        provideRouter([]),
        {
          provide: ReportingFacade,
          useValue: {
            assessments$,
            assessmentsLoading$: new BehaviorSubject(false),
            assessmentsError$: new BehaviorSubject(null),
            loadAssessments,
          },
        },
        { provide: AssessmentsFacade, useValue: { mine } },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        { provide: CommonService, useValue: { loginedUserInfo: { id: 'me', role } } },
        {
          provide: RosterDisplayService,
          useValue: {
            loadTeachers: () =>
              Promise.resolve([
                { id: 't1', firstName: 'Elena', lastName: 'Vance' },
                { id: 't2', firstName: 'Jose', lastName: 'SN' },
              ]),
            loadStudents: () => Promise.resolve([]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AssessmentsOverviewComponent);
    fixture.detectChanges();
    return fixture;
  }
  const settle = async (f: { whenStable(): Promise<unknown>; detectChanges(): void }) => {
    await f.whenStable();
    await flushPromises();
    f.detectChanges();
  };
  const el = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const text = (
    f: {
      nativeElement: HTMLElement;
    },
    sel: string
  ) => el(f).querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim();
  const rowsIn = (f: { nativeElement: HTMLElement }) =>
    Array.from(el(f).querySelectorAll('[data-testid="assessment-row"]'));

  describe('as an organization', () => {
    it('loads the assessments and lists every row with its details', async () => {
      const f = create('organization');
      await settle(f);
      expect(loadAssessments).toHaveBeenCalled();
      const first = rowsIn(f)[0].textContent ?? '';
      expect(rowsIn(f).length).toBe(3);
      expect(first).toContain('Attention heads checkpoint');
      expect(first).toContain('Timed quiz · 20 min · 70% pass');
      expect(first).toContain('Elena Vance');
      expect(rowsIn(f)[1].textContent).toContain('Untimed quiz · 70% pass');
    });

    it('summarises the four KPIs, weighting the pass rate by attempts', async () => {
      const f = create('organization');
      await settle(f);
      const kpis = Array.from(el(f).querySelectorAll('[data-testid="kpi"]')).map((k) =>
        k.textContent?.replace(/\s+/g, ' ').trim()
      );
      expect(kpis.length).toBe(4);
      expect(kpis[0]).toContain('3');
      expect(kpis[0]).toContain('Across 3 courses');
      expect(kpis[1]).toContain('1 draft not live');
      expect(kpis[2]).toContain('400');
      // (100 × 90% + 300 × 100%) / 400 attempts
      expect(kpis[3]).toContain('97.5%');
    });

    it('shows a dash for the score of an assessment nobody has taken', async () => {
      const f = create('organization');
      await settle(f);
      expect(rowsIn(f)[2].textContent).toContain('—');
    });

    it('narrows rows and KPIs to one teacher with the perspective switcher', async () => {
      const f = create('organization');
      await settle(f);
      expect(text(f, '[data-testid="perspective"]')).toBe(
        'Viewing all organization assessments (2 teachers)'
      );
      const select = el(f).querySelector('#perspective-select') as HTMLSelectElement;
      select.value = 't2';
      select.dispatchEvent(new Event('change'));
      f.detectChanges();
      expect(rowsIn(f).length).toBe(1);
      expect(text(f, '[data-testid="perspective"]')).toBe('Impersonating teacher: Jose SN');
      expect(el(f).querySelector('[data-testid="kpi"]')?.textContent).toContain('1');
    });

    it('filters by status and by search text', async () => {
      const f = create('organization');
      await settle(f);
      (
        Array.from(el(f).querySelectorAll('button.ds-segment')).find((b) =>
          b.textContent?.includes('Drafts')
        ) as HTMLButtonElement
      ).click();
      f.detectChanges();
      expect(rowsIn(f).length).toBe(1);
      expect(rowsIn(f)[0].textContent).toContain('Reflections quiz');

      (
        Array.from(el(f).querySelectorAll('button.ds-segment')).find((b) =>
          b.textContent?.includes('All')
        ) as HTMLButtonElement
      ).click();
      const search = el(f).querySelector('input[type="search"]') as HTMLInputElement;
      search.value = 'dataframes';
      search.dispatchEvent(new Event('input'));
      f.detectChanges();
      expect(rowsIn(f).length).toBe(1);
    });

    it('opens an assessment’s submissions from its title and View all', async () => {
      const f = create('organization');
      await settle(f);
      const links = Array.from(rowsIn(f)[0].querySelectorAll('a')).map((a) =>
        a.getAttribute('href')
      );
      expect(links).toContain('/assessments/a1');
      expect(links).toContain('/course-details/c-a1?tab=quizzes');
    });
  });

  describe('as a teacher', () => {
    it('shows their assessments without the perspective switcher', async () => {
      const f = create('teacher');
      await settle(f);
      expect(loadAssessments).toHaveBeenCalled();
      expect(el(f).querySelector('[data-testid="perspective-bar"]')).toBeNull();
      expect(rowsIn(f).length).toBe(3);
    });
  });

  describe('as a student', () => {
    it('shows their own assessments and never requests the staff report', async () => {
      const f = create('student');
      await settle(f);
      expect(loadAssessments).not.toHaveBeenCalled();
      expect(mine).toHaveBeenCalled();
      expect(el(f).querySelector('app-my-assessments')).not.toBeNull();
      expect(el(f).querySelector('[data-testid="kpi"]')).toBeNull();
    });
  });
});
