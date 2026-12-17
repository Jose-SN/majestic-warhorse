import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { flushPromises } from '@web-testing/flush';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { AssessmentSubmissionsComponent } from './assessment-submissions.component';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import {
  IAssessmentSubmissions,
  IStaffAttemptDetail,
  ISubmissionAttempt,
} from '@shared-services/api-service/assessments-api.service';

describe('AssessmentSubmissionsComponent', () => {
  const attempt = (id: string, n: number, score: number): ISubmissionAttempt => ({
    id,
    attemptNumber: n,
    status: 'graded',
    submittedAt: '2026-12-01T00:00:00Z',
    scorePoints: 9,
    maxPoints: 12,
    scorePercent: score,
    passed: score >= 70,
  });
  const submissions: IAssessmentSubmissions = {
    assessment: {
      assessmentId: 'as1',
      title: 'Attention heads',
      status: 'published',
      passMarkPercent: 70,
      timeLimitSeconds: 1200,
      courseId: 'c1',
      courseTitle: 'Transformers',
      courseCreatedBy: 't1',
      organizationId: 'org1',
      questionCount: 2,
    },
    students: [
      { userId: 's1', attempts: [attempt('a1', 1, 75), attempt('a2', 2, 92)] },
      { userId: 's2', attempts: [attempt('a3', 1, 58)] },
    ],
  };
  const detail = (id: string, over: Partial<IStaffAttemptDetail> = {}): IStaffAttemptDetail => ({
    attempt: attempt(id, id === 'a1' ? 1 : 2, id === 'a1' ? 75 : 92),
    userId: 's1',
    assessmentId: 'as1',
    passMarkPercent: 70,
    results: [
      {
        questionId: 'q1',
        prompt: 'Why split heads?',
        type: 'single',
        options: [
          { id: 'o1', text: 'Subspaces' },
          { id: 'o2', text: 'Speed' },
        ],
        response: ['o1'],
        correct: ['o1'],
        isCorrect: true,
        pointsAwarded: 1,
      },
      {
        questionId: 'q2',
        prompt: 'What if unscaled?',
        type: 'single',
        options: [
          { id: 'o3', text: 'Uniform' },
          { id: 'o4', text: 'Saturation' },
        ],
        response: ['o3'],
        correct: ['o4'],
        isCorrect: false,
        pointsAwarded: 0,
      },
    ],
    feedback: null,
    ...over,
  });

  let facade: {
    submissions: Mock;
    attemptDetail: Mock;
    saveFeedback: Mock;
  };
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  function create(subs: unknown = of(submissions)) {
    paramMap$ = new BehaviorSubject(convertToParamMap({ assessmentId: 'as1' }));
    facade = {
      submissions: vi.fn().mockReturnValue(subs),
      attemptDetail: vi.fn().mockImplementation((id: string) => of(detail(id))),
      saveFeedback: vi
        .fn()
        .mockImplementation((_id: string, note: string) =>
          of({ note, authorId: 't1', updatedAt: '2026-12-02T00:00:00Z' })
        ),
    };
    TestBed.configureTestingModule({
      imports: [AssessmentSubmissionsComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: paramMap$ } },
        { provide: AssessmentsFacade, useValue: facade },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { id: 'me', role: 'organization' } },
        },
        {
          provide: RosterDisplayService,
          useValue: {
            loadTeachers: () =>
              Promise.resolve([{ id: 't1', firstName: 'Elena', lastName: 'Vance' }]),
            loadStudents: () =>
              Promise.resolve([
                { id: 's1', firstName: 'Maya', lastName: 'Lin' },
                { id: 's2', firstName: 'Liam', lastName: 'Patel' },
              ]),
          },
        },
      ],
    });
    const f = TestBed.createComponent(AssessmentSubmissionsComponent);
    f.detectChanges();
    return f;
  }
  const settle = async (f: { whenStable(): Promise<unknown>; detectChanges(): void }) => {
    await f.whenStable();
    await flushPromises();
    f.detectChanges();
  };
  const el = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
  const students = (f: { nativeElement: HTMLElement }) =>
    Array.from(el(f).querySelectorAll('[data-testid="student"]')) as HTMLButtonElement[];

  it('loads the submissions for the assessment in the address', () => {
    create();
    expect(facade.submissions).toHaveBeenCalledTimes(1);
    expect(facade.submissions).toHaveBeenCalledWith('as1');
  });

  it('lists students with attempts, the previous → latest scores and a pass/fail chip', async () => {
    const f = create();
    await settle(f);
    const [maya, liam] = students(f).map((s) => norm(s.textContent));
    expect(maya).toContain('Maya Lin');
    expect(maya).toContain('2 attempts · Prev: 75% → Latest: 92%');
    expect(maya).toContain('92%');
    expect(liam).toContain('Liam Patel');
    expect(liam).toContain('1 attempt · Below pass mark');
    expect(norm(el(f).querySelector('[data-testid="teacher-chip"]')?.textContent)).toBe(
      'Elena Vance'
    );
  });

  it('opens the first student’s latest attempt with the answer key', async () => {
    const f = create();
    await settle(f);
    expect(facade.attemptDetail).toHaveBeenCalledWith('a2');
    expect(norm(el(f).querySelector('[data-testid="attempt-meta"]')?.textContent)).toBe(
      'Attempt #2 (latest) · 1 / 2 correct · Pass mark 70%'
    );
    const questions = Array.from(el(f).querySelectorAll('[data-testid="question"]')).map((q) =>
      norm(q.textContent)
    );
    expect(questions[0]).toContain('Correct (+1)');
    expect(questions[1]).toContain('Missed (0)');
    expect(questions[1]).toContain('Student answer: Uniform');
    expect(questions[1]).toContain('Correct answer: Saturation');
  });

  it('switches to another student and to an earlier attempt', async () => {
    const f = create();
    await settle(f);
    students(f)[1].click();
    f.detectChanges();
    expect(facade.attemptDetail).toHaveBeenCalledWith('a3');

    students(f)[0].click();
    f.detectChanges();
    const earlier = Array.from(
      el(f).querySelectorAll('[data-testid="inspector"] button.ds-segment')
    ).find((b) => b.textContent?.includes('#1')) as HTMLButtonElement;
    earlier.click();
    f.detectChanges();
    expect(facade.attemptDetail).toHaveBeenCalledWith('a1');
    expect(norm(el(f).querySelector('[data-testid="attempt-meta"]')?.textContent)).toContain(
      'Attempt #1 ·'
    );
  });

  it('prefills the saved note and saves an edited one', async () => {
    const f = create();
    facade.attemptDetail.mockImplementation((id: string) =>
      of(detail(id, { feedback: { note: 'Review scaling', authorId: 't1', updatedAt: '' } }))
    );
    await settle(f);
    f.componentInstance.selectAttempt('a2');
    f.detectChanges();
    const input = el(f).querySelector('#teacher-note') as HTMLInputElement;
    expect(input.value).toBe('Review scaling');

    input.value = '  Great work  ';
    input.dispatchEvent(new Event('input'));
    (el(f).querySelector('[data-testid="save-feedback"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(facade.saveFeedback).toHaveBeenCalledTimes(1);
    expect(facade.saveFeedback).toHaveBeenCalledWith('a2', 'Great work');
    expect(norm(el(f).textContent)).toContain('Feedback saved.');
  });

  it('does not allow saving an empty note', async () => {
    const f = create();
    await settle(f);
    const button = el(f).querySelector('[data-testid="save-feedback"]') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    f.componentInstance.saveFeedback();
    expect(facade.saveFeedback).not.toHaveBeenCalled();
  });

  it('shows the server’s reason when saving fails', async () => {
    const f = create();
    facade.saveFeedback.mockReturnValue(
      throwError(() => ({ message: 'You are not allowed to manage this assessment' }))
    );
    await settle(f);
    f.componentInstance.note.setValue('Hello');
    f.componentInstance.saveFeedback();
    f.detectChanges();
    expect(norm(el(f).querySelector('[role="alert"]')?.textContent)).toBe(
      'You are not allowed to manage this assessment'
    );
  });

  it('explains when nobody has submitted yet', async () => {
    const f = create(of({ ...submissions, students: [] }));
    await settle(f);
    expect(norm(el(f).textContent)).toContain('No graded attempts yet.');
    expect(facade.attemptDetail).not.toHaveBeenCalled();
  });

  it('shows the error when the assessment cannot be opened', async () => {
    const f = create(
      throwError(() => ({ message: 'You are not allowed to manage this assessment' }))
    );
    await settle(f);
    expect(norm(el(f).querySelector('[role="alert"]')?.textContent)).toBe(
      'You are not allowed to manage this assessment'
    );
  });
});
