import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MyAssessmentsComponent } from './my-assessments.component';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import {
  IAttemptResult,
  IMyAssessment,
  IMyAttempt,
} from '@shared-services/api-service/assessments-api.service';

describe('MyAssessmentsComponent', () => {
  const mineRow = (id: string, over: Partial<IMyAssessment> = {}): IMyAssessment => ({
    assessmentId: id,
    title: `Quiz ${id}`,
    courseId: `c-${id}`,
    courseTitle: 'Python',
    questionCount: 18,
    timeLimitSeconds: 2700,
    passMarkPercent: 60,
    maxAttempts: 2,
    attemptsUsed: 0,
    bestScorePercent: null,
    passed: false,
    inProgress: false,
    lastAttemptId: null,
    ...over,
  });
  const attempt = (n: number, score: number, over: Partial<IMyAttempt> = {}): IMyAttempt => ({
    id: `at${n}`,
    attemptNumber: n,
    status: 'graded',
    submittedAt: '2026-12-01T00:00:00Z',
    scorePoints: 9,
    maxPoints: 12,
    scorePercent: score,
    passed: score >= 60,
    feedback: null,
    ...over,
  });
  const result = (released = true): IAttemptResult => ({
    attempt: {
      id: 'at2',
      assessmentId: 'a2',
      userId: 'me',
      courseId: 'c-a2',
      attemptNumber: 2,
      status: 'graded',
      startedAt: '',
      needsManualGrading: false,
      scorePercent: 92,
      passed: true,
    },
    feedbackReleased: released,
    results: released
      ? [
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
            explanation: 'Large dot products saturate softmax.',
          },
        ]
      : [{ questionId: 'q1', response: ['o1'], isCorrect: true, pointsAwarded: 1 }],
  });

  let facade: {
    mine: Mock;
    myAttemptsFor: Mock;
    reviewAttempt: Mock;
  };

  function create(list: IMyAssessment[], attempts: IMyAttempt[] = [], released = true) {
    facade = {
      mine: vi.fn().mockReturnValue(of(list)),
      myAttemptsFor: vi.fn().mockReturnValue(of(attempts)),
      reviewAttempt: vi.fn().mockReturnValue(of(result(released))),
    };
    TestBed.configureTestingModule({
      imports: [MyAssessmentsComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentsFacade, useValue: facade },
        { provide: CommonService, useValue: { loginedUserInfo: { id: 'me', role: 'student' } } },
      ],
    });
    const f = TestBed.createComponent(MyAssessmentsComponent);
    f.detectChanges();
    return f;
  }
  const el = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const cards = (f: { nativeElement: HTMLElement }) =>
    Array.from(el(f).querySelectorAll('[data-testid="assessment-card"]'));
  const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

  it('shows a card per assessment with its state and attempts used', () => {
    const f = create([
      mineRow('a1'),
      mineRow('a2', { attemptsUsed: 1, bestScorePercent: 92, passed: true, lastAttemptId: 'at2' }),
      mineRow('a3', { attemptsUsed: 1, bestScorePercent: 40, passed: false, lastAttemptId: 'at9' }),
    ]);
    const [fresh, passed, failed] = cards(f).map((c) => norm(c.textContent));
    expect(fresh).toContain('Not started');
    expect(fresh).toContain('Python · 18 questions · 45 min');
    expect(fresh).toContain('0 of 2 attempts used');
    expect(fresh).toContain('Start assessment');
    expect(passed).toContain('Passed · 92%');
    expect(passed).toContain('Retake quiz');
    expect(failed).toContain('Not passed · 40%');
  });

  it('points Start at the course’s Quizzes tab', () => {
    const f = create([mineRow('a1')]);
    const start = Array.from(cards(f)[0].querySelectorAll('a')).find((a) =>
      a.textContent?.includes('Start')
    );
    expect(start?.getAttribute('href')).toBe('/course-details/c-a1?tab=quizzes');
  });

  it('disables retakes once the attempts are used up', () => {
    const f = create([
      mineRow('a1', {
        attemptsUsed: 2,
        maxAttempts: 2,
        bestScorePercent: 50,
        passed: false,
        lastAttemptId: 'at1',
      }),
    ]);
    expect(norm(cards(f)[0].textContent)).toContain('No attempts left');
    expect(Array.from(cards(f)[0].querySelectorAll('a')).length).toBe(0);
  });

  it('offers Continue for an in-progress attempt and shows unlimited attempts plainly', () => {
    const f = create([mineRow('a1', { inProgress: true, maxAttempts: null, attemptsUsed: 1 })]);
    const text = norm(cards(f)[0].textContent);
    expect(text).toContain('In progress');
    expect(text).toContain('Continue');
    expect(text).toContain('1 attempt used');
  });

  it('averages the best scores of attempted assessments', () => {
    const f = create([
      mineRow('a1'),
      mineRow('a2', { bestScorePercent: 90, passed: true, lastAttemptId: 'x', attemptsUsed: 1 }),
      mineRow('a3', { bestScorePercent: 80, passed: true, lastAttemptId: 'y', attemptsUsed: 1 }),
    ]);
    expect(norm(el(f).querySelector('[data-testid="average-score"]')?.textContent)).toBe(
      'Avg score: 85%'
    );
  });

  it('hides the average until something has been attempted', () => {
    expect(el(create([mineRow('a1')])).querySelector('[data-testid="average-score"]')).toBeNull();
  });

  describe('previous responses', () => {
    const list = [
      mineRow('a2', { attemptsUsed: 2, bestScorePercent: 92, passed: true, lastAttemptId: 'at2' }),
    ];

    it('opens the latest attempt first and shows the instructor note', () => {
      const f = create(list, [
        attempt(1, 75, { feedback: { note: 'Good first pass', authorId: 't1', updatedAt: '' } }),
        attempt(2, 92, { feedback: { note: 'Great improvement', authorId: 't1', updatedAt: '' } }),
      ]);
      expect(facade.myAttemptsFor).toHaveBeenCalledWith('a2');
      expect(facade.reviewAttempt).toHaveBeenCalledWith('at2', 'me');
      expect(norm(el(f).querySelector('[data-testid="feedback"]')?.textContent)).toContain(
        'Great improvement'
      );
      const questions = Array.from(el(f).querySelectorAll('[data-testid="question"]')).map((q) =>
        norm(q.textContent)
      );
      expect(questions[0]).toContain('Correct');
      expect(questions[0]).toContain('Subspaces');
      expect(questions[1]).toContain('Missed');
      expect(questions[1]).toContain('Your response: Uniform');
      expect(questions[1]).toContain('Correct answer: Saturation');
      expect(questions[1]).toContain('Explanation: Large dot products saturate softmax.');
    });

    it('switches attempt and swaps the note', () => {
      const f = create(list, [
        attempt(1, 75, { feedback: { note: 'Good first pass', authorId: 't1', updatedAt: '' } }),
        attempt(2, 92),
      ]);
      expect(el(f).querySelector('[data-testid="feedback"]')).toBeNull();
      const first = Array.from(
        el(f).querySelectorAll('[data-testid="responses"] button.ds-segment')
      ).find((b) => b.textContent?.includes('#1')) as HTMLButtonElement;
      first.click();
      f.detectChanges();
      expect(facade.reviewAttempt).toHaveBeenCalledWith('at1', 'me');
      expect(norm(el(f).querySelector('[data-testid="feedback"]')?.textContent)).toContain(
        'Good first pass'
      );
    });

    it('explains when the instructor has not released the answers', () => {
      const f = create(list, [attempt(2, 92)], false);
      expect(el(f).querySelector('[data-testid="answers-hidden"]')).not.toBeNull();
      expect(el(f).querySelector('[data-testid="question"]')).toBeNull();
    });

    it('reports a failed history load', () => {
      const f = create(list);
      facade.myAttemptsFor.mockReturnValue(throwError(() => ({ message: 'nope' })));
      (
        Array.from(el(f).querySelectorAll('button')).find((b) =>
          b.textContent?.includes('Responses')
        ) as HTMLButtonElement
      ).click();
      f.detectChanges();
      expect(norm(el(f).textContent)).toContain('Could not load your attempts.');
    });
  });

  it('shows an empty state when there are no assessments', () => {
    expect(norm(el(create([])).textContent)).toContain('No assessments yet.');
  });

  it('shows the load error', () => {
    facade = {
      mine: vi.fn().mockReturnValue(throwError(() => ({ message: 'Server down' }))),
      myAttemptsFor: vi.fn(),
      reviewAttempt: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [MyAssessmentsComponent],
      providers: [
        provideRouter([]),
        { provide: AssessmentsFacade, useValue: facade },
        { provide: CommonService, useValue: { loginedUserInfo: { id: 'me' } } },
      ],
    });
    const f = TestBed.createComponent(MyAssessmentsComponent);
    f.detectChanges();
    expect(norm(f.nativeElement.querySelector('[role="alert"]')?.textContent)).toBe('Server down');
  });
});
