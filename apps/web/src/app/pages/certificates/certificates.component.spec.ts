import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CertificatesComponent } from './certificates.component';
import { CertificatesFacade } from '@shared-services/store/certificates/certificates.facade';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { ICertificate } from '@shared-services/api-service/certificates-api.service';
import { ILearningHistory } from '@shared-services/api-service/learning-history-api.service';

describe('CertificatesComponent', () => {
  const mine$ = new BehaviorSubject<ICertificate[]>([]);
  const orgCerts$ = new BehaviorSubject<ICertificate[]>([]);
  const orgCourses$ = new BehaviorSubject<
    {
      id: string;
      title: string;
    }[]
  >([]);
  const history$ = new BehaviorSubject<ILearningHistory | null>(null);
  let facade: {
    loadMine: Mock;
    loadOrg: Mock;
    award: Mock;
  };
  let historyFacade: {
    load: Mock;
  };

  const earned = (
    id: string,
    courseId: string,
    title: string,
    issuedAt: string,
    issuedBy?: string
  ): ICertificate => ({
    id,
    userId: 'me',
    courseId,
    courseTitle: title,
    serial: `PTX-${id}`,
    issuedAt,
    issuedBy: issuedBy ?? null,
  });

  const history = (courses: ILearningHistory['courses']): ILearningHistory => ({
    courses,
    assessments: [],
    certificates: [],
    stats: {
      coursesEnrolled: 0,
      coursesCompleted: 0,
      assessmentsTaken: 0,
      assessmentsPassed: 0,
      averageScorePercent: 0,
      certificatesEarned: 0,
    },
    timeline: [],
  });

  function create(role: string) {
    facade = {
      loadMine: vi.fn(),
      loadOrg: vi.fn(),
      award: vi
        .fn()
        .mockReturnValue(
          of(earned('new', 'c1', 'Everyday digital skills', '2026-12-12T00:00:00Z', 'admin'))
        ),
    };
    historyFacade = { load: vi.fn() };
    TestBed.configureTestingModule({
      imports: [CertificatesComponent],
      providers: [
        provideRouter([]),
        {
          provide: CertificatesFacade,
          useValue: {
            ...facade,
            certificates$: mine$,
            orgCertificates$: orgCerts$,
            orgCourses$: orgCourses$,
            loading$: new BehaviorSubject(false),
            saving$: new BehaviorSubject(false),
            error$: new BehaviorSubject(null),
          },
        },
        { provide: LearningHistoryFacade, useValue: { ...historyFacade, history$ } },
        {
          provide: SessionFacade,
          useValue: { organizationId: () => 'org1', activeOrganizationName: () => 'Sunday School' },
        },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { id: 'me', role, name: 'Maya Lin' } },
        },
        {
          provide: RosterDisplayService,
          useValue: {
            loadStudents: () =>
              Promise.resolve([{ id: 's1', firstName: 'Tara', lastName: 'Bose' }]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(CertificatesComponent);
    fixture.detectChanges();
    return fixture;
  }

  const text = (fixture: { nativeElement: HTMLElement }) => fixture.nativeElement.textContent ?? '';
  const q = <T extends Element>(
    fixture: {
      nativeElement: HTMLElement;
    },
    sel: string
  ) => fixture.nativeElement.querySelector<T>(sel);
  const all = (
    fixture: {
      nativeElement: HTMLElement;
    },
    sel: string
  ) => Array.from(fixture.nativeElement.querySelectorAll(sel));

  beforeEach(() => {
    mine$.next([]);
    orgCerts$.next([]);
    orgCourses$.next([]);
    history$.next(null);
  });

  describe('as a learner', () => {
    it('loads their own certificates and course progress', () => {
      create('student');
      expect(facade.loadMine).toHaveBeenCalledWith('me');
      expect(historyFacade.load).toHaveBeenCalledWith('me');
      expect(facade.loadOrg).not.toHaveBeenCalled();
    });

    it('shows an empty state with a link to courses', () => {
      const fixture = create('student');
      expect(text(fixture)).toContain('You haven’t earned a certificate yet');
      expect(q(fixture, '[data-testid="cert-row"]')).toBeNull();
    });

    it('lists certificates and features the newest one', () => {
      mine$.next([
        earned('b', 'c2', 'Abhihu introduction', '2026-12-12T00:00:00Z'),
        earned('a', 'c1', 'Everyday digital skills', '2026-12-08T00:00:00Z'),
      ]);
      const fixture = create('student');
      expect(all(fixture, '[data-testid="cert-row"]').length).toBe(2);
      expect(q(fixture, '[data-testid="featured-course"]')?.textContent).toContain(
        'Abhihu introduction'
      );
      expect(q(fixture, '[data-testid="featured-holder"]')?.textContent).toContain('Maya Lin');
      expect(text(fixture)).toContain('2 verified');
    });

    it('previews the certificate whose Preview button is pressed', () => {
      mine$.next([
        earned('b', 'c2', 'Abhihu introduction', '2026-12-12T00:00:00Z'),
        earned('a', 'c1', 'Everyday digital skills', '2026-12-08T00:00:00Z'),
      ]);
      const fixture = create('student');
      const previews = all(fixture, '[data-testid="preview-btn"]') as HTMLButtonElement[];
      previews[1].click();
      fixture.detectChanges();
      expect(q(fixture, '[data-testid="featured-course"]')?.textContent).toContain(
        'Everyday digital skills'
      );
    });

    it('lists unfinished courses as pending with the lessons left', () => {
      mine$.next([earned('a', 'c1', 'Everyday digital skills', '2026-12-08T00:00:00Z')]);
      history$.next(
        history([
          {
            courseId: 'c1',
            courseTitle: 'Everyday digital skills',
            totalLessons: 4,
            completedLessons: 4,
            completionPercent: 100,
            completed: true,
          },
          {
            courseId: 'c3',
            courseTitle: 'Python for data science',
            totalLessons: 10,
            completedLessons: 6,
            completionPercent: 60,
            completed: false,
          },
        ])
      );
      const fixture = create('student');
      const pending = all(fixture, '[data-testid="pending-row"]');
      expect(pending.length).toBe(1);
      expect(pending[0].textContent).toContain('Python for data science');
      expect(pending[0].textContent).toContain('60% complete');
      expect(pending[0].textContent).toContain('4 lessons left');
      expect(pending[0].querySelector('a')?.getAttribute('href')).toBe('/course-details/c3');
    });

    it('offers to claim a finished course that has no certificate yet', () => {
      history$.next(
        history([
          {
            courseId: 'c4',
            courseTitle: 'Data basics',
            totalLessons: 3,
            completedLessons: 3,
            completionPercent: 100,
            completed: true,
          },
        ])
      );
      const fixture = create('student');
      expect(all(fixture, '[data-testid="pending-row"]')[0].textContent).toContain(
        'Ready to claim'
      );
    });

    it('does not offer the award form', () => {
      const fixture = create('student');
      expect(q(fixture, '[data-testid="add-certificate"]')).toBeNull();
    });
  });

  describe('as an organization', () => {
    beforeEach(() => {
      orgCourses$.next([
        { id: 'c1', title: 'Everyday digital skills' },
        { id: 'c2', title: 'Abhihu introduction' },
      ]);
      orgCerts$.next([
        { ...earned('a', 'c1', 'Everyday digital skills', '2026-12-08T00:00:00Z'), userId: 's1' },
      ]);
    });

    it('loads the organization overview, not a personal list', () => {
      create('organization');
      expect(facade.loadOrg).toHaveBeenCalled();
      expect(facade.loadMine).not.toHaveBeenCalled();
      expect(historyFacade.load).not.toHaveBeenCalled();
    });

    it('lists issued certificates with the student’s name', async () => {
      const fixture = create('organization');
      await fixture.whenStable();
      fixture.detectChanges();
      const row = all(fixture, '[data-testid="cert-row"]')[0];
      expect(row.textContent).toContain('Everyday digital skills');
      expect(row.textContent).toContain('Tara Bose');
    });

    it('marks certificates the organization awarded by hand', () => {
      orgCerts$.next([
        {
          ...earned('a', 'c1', 'Everyday digital skills', '2026-12-08T00:00:00Z', 'admin'),
          userId: 's1',
        },
      ]);
      const fixture = create('organization');
      expect(all(fixture, '[data-testid="cert-row"]')[0].textContent).toContain('Awarded by hand');
    });

    it('opens the award form from the Add certificate button', () => {
      const fixture = create('organization');
      expect(q(fixture, '[data-testid="award-form"]')).toBeNull();
      q<HTMLButtonElement>(fixture, '[data-testid="add-certificate"]')!.click();
      fixture.detectChanges();
      expect(q(fixture, '[data-testid="award-form"]')).not.toBeNull();
    });

    async function openForm() {
      const fixture = create('organization');
      await fixture.whenStable();
      q<HTMLButtonElement>(fixture, '[data-testid="add-certificate"]')!.click();
      fixture.detectChanges();
      return fixture;
    }

    function fill(
      fixture: {
        nativeElement: HTMLElement;
        detectChanges(): void;
      },
      student: string,
      course: string,
      date = ''
    ) {
      const set = (id: string, value: string) => {
        const el = q<HTMLSelectElement | HTMLInputElement>(fixture, id)!;
        el.value = value;
        el.dispatchEvent(new Event('change'));
        el.dispatchEvent(new Event('input'));
      };
      set('#cert-student', student);
      set('#cert-course', course);
      if (date) set('#cert-date', date);
      fixture.detectChanges();
    }

    it('does not award until a student and a course are chosen', async () => {
      const fixture = await openForm();
      q<HTMLFormElement>(fixture, '[data-testid="award-form"]')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(facade.award).not.toHaveBeenCalled();
    });

    it('awards the chosen course to the chosen student', async () => {
      const fixture = await openForm();
      fill(fixture, 's1', 'c2');
      q<HTMLFormElement>(fixture, '[data-testid="award-form"]')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(facade.award).toHaveBeenCalledWith('s1', 'c2', undefined);
      expect(text(fixture)).toContain('Certificate awarded to Tara Bose');
      expect(q(fixture, '[data-testid="award-form"]')).toBeNull();
    });

    it('sends the issue date when one is given', async () => {
      const fixture = await openForm();
      fill(fixture, 's1', 'c2', '2026-12-01');
      q<HTMLFormElement>(fixture, '[data-testid="award-form"]')!.dispatchEvent(new Event('submit'));
      expect(facade.award).toHaveBeenCalledWith('s1', 'c2', '2026-12-01');
    });

    it('shows the server’s reason when the award is refused', async () => {
      const fixture = await openForm();
      facade.award.mockReturnValue(
        throwError(() => ({ message: 'This student already has a certificate for the course' }))
      );
      fill(fixture, 's1', 'c1');
      q<HTMLFormElement>(fixture, '[data-testid="award-form"]')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(q(fixture, '[role="alert"]')?.textContent).toContain('already has a certificate');
      expect(q(fixture, '[data-testid="award-form"]')).not.toBeNull();
    });
  });
});
