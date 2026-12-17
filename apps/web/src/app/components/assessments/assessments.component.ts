import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { QuestionBanksFacade } from '@shared-services/store/question-banks/question-banks.facade';
import { AiLearningFacade } from '@shared-services/store/ai-learning/ai-learning.facade';
import { IAiGroundedAnswer } from '@shared-services/api-service/ai-learning-api.service';
import { AiAnswerComponent } from '../ai-answer/ai-answer.component';
import {
  IQuestionBank,
  IQuestionBankItem,
} from '@shared-services/api-service/question-banks-api.service';
import {
  AssessmentFeedbackMode,
  AssessmentQuestionType,
  IAssessment,
  IAssessmentAttempt,
  IAssessmentQuestion,
  IAssessmentReport,
  IAttemptResult,
  IAttemptSession,
} from '@shared-services/api-service/assessments-api.service';

type Mode = 'list' | 'take' | 'result';

/** Draft used by the author's new-question form. */
interface QuestionDraft {
  prompt: string;
  type: AssessmentQuestionType;
  options: { id: string; text: string }[];
  correct: string[];
  explanation: string;
  points: number;
}

/**
 * Auto-graded quizzes/exams for a course. Students take attempts and see graded
 * results; authors (course owner / teacher / org) build assessments and view
 * performance reports. Complements the free-form questionnaire (manual grading).
 */
@Component({
  selector: 'app-assessments',
  imports: [CommonModule, FormsModule, AiAnswerComponent],
  templateUrl: './assessments.component.html',
  styleUrl: './assessments.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentsComponent implements OnInit, OnDestroy {
  readonly courseId = input<string>('');
  /** Course owner / teacher / org admin — may build and grade. */
  readonly canManage = input<boolean>(false);

  private readonly facade = inject(AssessmentsFacade);
  private readonly banksFacade = inject(QuestionBanksFacade);
  private readonly aiFacade = inject(AiLearningFacade);
  private readonly commonService = inject(CommonService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  readonly assessments = signal<IAssessment[]>([]);
  readonly attempts = signal<IAssessmentAttempt[]>([]);
  readonly mode = signal<Mode>('list');
  readonly busy = signal(false);

  // -- taking ---------------------------------------------------------------
  readonly session = signal<IAttemptSession | null>(null);
  readonly result = signal<IAttemptResult | null>(null);
  /** AI explanations of incorrect answers, keyed by `attemptId:questionId`. */
  readonly aiExplanations = signal<Record<string, IAiGroundedAnswer>>({});
  readonly explainingId = signal<string | null>(null);
  readonly explainError = signal<Record<string, string>>({});
  /** questionId -> selected option ids (choice) or [text] (short). */
  private responses = new Map<string, string[]>();
  /** Remaining seconds for a timed attempt, or null when untimed. */
  readonly remainingSeconds = signal<number | null>(null);
  private timerId: ReturnType<typeof setInterval> | null = null;
  /** Guards against a double submit when the auto-submit races a manual click. */
  private submitLocked = false;

  // -- authoring ------------------------------------------------------------
  readonly expandedId = signal<string | null>(null);
  readonly questionsByAssessment = signal<Record<string, IAssessmentQuestion[]>>({});
  readonly reportByAssessment = signal<Record<string, IAssessmentReport>>({});
  readonly showNewForm = signal(false);

  newAssessment = this.blankAssessment();
  newQuestion = this.blankQuestion();

  // -- question banks (reuse) -----------------------------------------------
  readonly banks = signal<IQuestionBank[]>([]);
  /** Assessment id whose import-from-bank panel is open, or null. */
  readonly bankPanelFor = signal<string | null>(null);
  readonly selectedBank = signal<IQuestionBank | null>(null);
  private bankItemSelection = new Set<string>();
  newBankTitle = '';

  readonly feedbackModes: { value: AssessmentFeedbackMode; label: string }[] = [
    { value: 'after_submit', label: 'After submit' },
    { value: 'immediate', label: 'Immediately' },
    { value: 'never', label: 'Never' },
  ];
  readonly questionTypes: { value: AssessmentQuestionType; label: string }[] = [
    { value: 'single', label: 'Single choice' },
    { value: 'multiple', label: 'Multiple answers' },
    { value: 'truefalse', label: 'True / false' },
    { value: 'short', label: 'Short answer' },
  ];

  get userId(): string {
    return this.commonService.loginedUserInfo?.id ?? '';
  }

  ngOnInit(): void {
    this.facade.assessments$.pipe(takeUntil(this.destroy$)).subscribe((list) => {
      this.assessments.set(list);
      this.cdr.markForCheck();
    });
    this.facade.attempts$.pipe(takeUntil(this.destroy$)).subscribe((list) => {
      this.attempts.set(list);
      this.cdr.markForCheck();
    });
    this.banksFacade.banks$.pipe(takeUntil(this.destroy$)).subscribe((list) => {
      this.banks.set(list);
      this.cdr.markForCheck();
    });
    this.reload();
  }

  private reload(): void {
    const courseId = this.courseId();
    if (!courseId) return;
    this.facade.loadByCourse(courseId, this.canManage() ? 'author' : 'student');
    if (!this.canManage() && this.userId) {
      this.facade.loadMyAttempts(this.userId, courseId);
    }
  }

  // =========================================================================
  // Student — attempt tracking helpers
  // =========================================================================

  attemptsUsed(assessmentId: string): number {
    return this.attempts().filter((a) => a.assessmentId === assessmentId).length;
  }

  bestScore(assessmentId: string): number | null {
    const scores = this.attempts()
      .filter((a) => a.assessmentId === assessmentId && a.scorePercent != null)
      .map((a) => a.scorePercent as number);
    return scores.length ? Math.max(...scores) : null;
  }

  attemptsRemaining(a: IAssessment): number | null {
    if (a.maxAttempts == null) return null;
    return Math.max(0, a.maxAttempts - this.attemptsUsed(a.id));
  }

  canStart(a: IAssessment): boolean {
    const remaining = this.attemptsRemaining(a);
    return remaining == null || remaining > 0;
  }

  // =========================================================================
  // Student — take flow
  // =========================================================================

  start(a: IAssessment): void {
    if (!this.userId) {
      this.toast('Please sign in to take this assessment', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    this.busy.set(true);
    this.facade
      .startAttempt(a.id, this.userId, this.courseId())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (session) => {
          this.busy.set(false);
          this.responses = new Map();
          this.submitLocked = false;
          this.session.set(session);
          this.result.set(null);
          this.mode.set('take');
          this.beginTimer(session);
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.busy.set(false);
          this.toast(err?.message ?? 'Could not start the assessment', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  isSelected(questionId: string, optionId: string): boolean {
    return (this.responses.get(questionId) ?? []).includes(optionId);
  }

  selectOption(question: { id: string; type: AssessmentQuestionType }, optionId: string): void {
    if (question.type === 'multiple') {
      const current = new Set(this.responses.get(question.id) ?? []);
      if (current.has(optionId)) current.delete(optionId);
      else current.add(optionId);
      this.responses.set(question.id, [...current]);
    } else {
      this.responses.set(question.id, [optionId]);
    }
    this.cdr.markForCheck();
  }

  shortValue(questionId: string): string {
    return this.responses.get(questionId)?.[0] ?? '';
  }

  setShort(questionId: string, value: string): void {
    this.responses.set(questionId, value ? [value] : []);
  }

  submit(): void {
    const session = this.session();
    if (!session) return;
    if (this.submitLocked) return;
    this.submitLocked = true;
    this.stopTimer();
    const answers = session.questions.map((q) => ({
      questionId: q.id,
      response: this.responses.get(q.id) ?? [],
    }));
    this.busy.set(true);
    this.facade
      .submitAttempt(session.attempt.id, this.userId, answers)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          this.result.set(result);
          this.mode.set('result');
          this.reload();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.busy.set(false);
          this.submitLocked = false;
          this.toast(err?.message ?? 'Could not submit the assessment', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  // -- countdown (timed attempts) -------------------------------------------

  /** Start the countdown for a timed attempt; auto-submits at zero. */
  private beginTimer(session: IAttemptSession): void {
    this.stopTimer();
    const expiresAt = session.attempt.expiresAt
      ? new Date(session.attempt.expiresAt).getTime()
      : null;
    if (!expiresAt) {
      this.remainingSeconds.set(null);
      return;
    }
    const tick = () => {
      const secs = Math.max(0, Math.round((expiresAt - Date.now()) / 1000));
      this.remainingSeconds.set(secs);
      if (secs <= 0) {
        this.stopTimer();
        // Time is up: auto-submit what is answered. The backend enforces the
        // deadline; submitting at zero stays within its latency grace.
        this.submit();
      }
      this.cdr.markForCheck();
    };
    tick();
    this.timerId = setInterval(tick, 1000);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /** mm:ss for the countdown, or '' when untimed. */
  get remainingLabel(): string {
    const s = this.remainingSeconds();
    if (s == null) return '';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  }

  /** True in the final minute, for emphasis. */
  get lowTime(): boolean {
    const s = this.remainingSeconds();
    return s != null && s <= 60;
  }

  review(attempt: IAssessmentAttempt): void {
    this.busy.set(true);
    this.facade
      .reviewAttempt(attempt.id, this.userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          this.result.set(result);
          this.session.set(null);
          this.mode.set('result');
          this.cdr.markForCheck();
        },
        error: () => {
          this.busy.set(false);
          this.toast('Could not load the attempt', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  backToList(): void {
    this.stopTimer();
    this.remainingSeconds.set(null);
    this.mode.set('list');
    this.session.set(null);
    this.result.set(null);
  }

  explainKey(attemptId: string, questionId: string): string {
    return `${attemptId}:${questionId}`;
  }

  explainWithAi(attemptId: string, questionId: string): void {
    const key = this.explainKey(attemptId, questionId);
    this.explainingId.set(key);
    this.explainError.update((m) => ({ ...m, [key]: '' }));
    this.aiFacade.explainAnswer(attemptId, questionId).subscribe({
      next: (answer) => {
        this.explainingId.set(null);
        this.aiExplanations.update((m) => ({ ...m, [key]: answer }));
      },
      error: (err: { message?: string }) => {
        this.explainingId.set(null);
        this.explainError.update((m) => ({
          ...m,
          [key]: err?.message || 'Could not get an explanation right now.',
        }));
      },
    });
  }

  /** Human label for a stored response on the result screen. */
  optionText(questionId: string, optionId: string): string {
    const q = this.session()?.questions.find((x) => x.id === questionId);
    const opt = q?.options.find((o) => o.id === optionId);
    return opt?.text ?? optionId;
  }

  // =========================================================================
  // Author — build flow
  // =========================================================================

  toggleExpand(a: IAssessment): void {
    if (this.expandedId() === a.id) {
      this.expandedId.set(null);
      return;
    }
    this.expandedId.set(a.id);
    this.loadQuestions(a.id);
    this.loadReport(a.id);
  }

  private loadQuestions(id: string): void {
    this.facade
      .detail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (full) => {
          this.questionsByAssessment.update((map) => ({
            ...map,
            [id]: full.questions ?? [],
          }));
          this.cdr.markForCheck();
        },
        error: () => undefined,
      });
  }

  private loadReport(id: string): void {
    this.facade
      .report(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (report) => {
          this.reportByAssessment.update((map) => ({ ...map, [id]: report }));
          this.cdr.markForCheck();
        },
        error: () => undefined,
      });
  }

  questionsFor(id: string): IAssessmentQuestion[] {
    return this.questionsByAssessment()[id] ?? [];
  }

  reportFor(id: string): IAssessmentReport | undefined {
    return this.reportByAssessment()[id];
  }

  createAssessment(): void {
    const draft = this.newAssessment;
    if (!draft.title.trim()) {
      this.toast('Enter a title', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    this.busy.set(true);
    this.facade
      .create({
        courseId: this.courseId(),
        organizationId:
          this.commonService.loginedUserInfo?.organization_id ?? undefined,
        title: draft.title.trim(),
        description: draft.description.trim() || null,
        passMarkPercent: Number(draft.passMarkPercent) || 60,
        timeLimitSeconds: draft.timeLimitMinutes ? Number(draft.timeLimitMinutes) * 60 : null,
        maxAttempts: draft.maxAttempts ? Number(draft.maxAttempts) : null,
        shuffleQuestions: draft.shuffleQuestions,
        shuffleOptions: draft.shuffleOptions,
        feedbackMode: draft.feedbackMode,
        status: 'draft',
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.newAssessment = this.blankAssessment();
          this.showNewForm.set(false);
          this.toast('Assessment created', TOASTER_MESSAGE_TYPE.SUCCESS);
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.busy.set(false);
          this.toast(err?.message ?? 'Could not create assessment', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  togglePublish(a: IAssessment): void {
    const status = a.status === 'published' ? 'draft' : 'published';
    this.facade
      .update(a.id, { status })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () =>
          this.toast(
            status === 'published' ? 'Published' : 'Unpublished',
            TOASTER_MESSAGE_TYPE.SUCCESS
          ),
        error: (err) =>
          this.toast(err?.message ?? 'Could not update', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  deleteAssessment(a: IAssessment): void {
    this.facade
      .remove(a.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => this.toast('Assessment deleted', TOASTER_MESSAGE_TYPE.SUCCESS),
        error: (err) =>
          this.toast(err?.message ?? 'Could not delete', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  // -- question draft -------------------------------------------------------

  onQuestionTypeChange(): void {
    const q = this.newQuestion;
    if (q.type === 'truefalse') {
      q.options = [
        { id: 'true', text: 'True' },
        { id: 'false', text: 'False' },
      ];
      q.correct = [];
    } else if (q.type === 'short') {
      q.options = [];
      q.correct = [''];
    } else if (q.options.length < 2) {
      q.options = [this.blankOption(), this.blankOption()];
      q.correct = [];
    }
  }

  addOption(): void {
    this.newQuestion.options.push(this.blankOption());
  }

  removeOption(index: number): void {
    const removed = this.newQuestion.options[index];
    this.newQuestion.options.splice(index, 1);
    this.newQuestion.correct = this.newQuestion.correct.filter((id) => id !== removed.id);
  }

  toggleCorrect(optionId: string): void {
    const q = this.newQuestion;
    if (q.type === 'multiple') {
      q.correct = q.correct.includes(optionId)
        ? q.correct.filter((id) => id !== optionId)
        : [...q.correct, optionId];
    } else {
      q.correct = [optionId];
    }
  }

  isCorrectChecked(optionId: string): boolean {
    return this.newQuestion.correct.includes(optionId);
  }

  setShortAnswer(value: string): void {
    this.newQuestion.correct = [value];
  }

  addQuestion(assessmentId: string): void {
    const q = this.newQuestion;
    if (!q.prompt.trim()) {
      this.toast('Enter a question prompt', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    const correct =
      q.type === 'short' ? q.correct.map((s) => s.trim()).filter(Boolean) : q.correct;
    if (correct.length === 0) {
      this.toast('Mark at least one correct answer', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    this.busy.set(true);
    this.facade
      .addQuestion(assessmentId, {
        prompt: q.prompt.trim(),
        type: q.type,
        options: q.type === 'short' ? [] : q.options,
        correct,
        explanation: q.explanation.trim() || null,
        points: Number(q.points) || 1,
        position: this.questionsFor(assessmentId).length,
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.newQuestion = this.blankQuestion();
          this.loadQuestions(assessmentId);
          this.toast('Question added', TOASTER_MESSAGE_TYPE.SUCCESS);
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.busy.set(false);
          this.toast(err?.message ?? 'Could not add question', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  deleteQuestion(assessmentId: string, questionId: string): void {
    this.facade
      .deleteQuestion(questionId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loadQuestions(assessmentId);
          this.toast('Question removed', TOASTER_MESSAGE_TYPE.SUCCESS);
        },
        error: () => this.toast('Could not remove question', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  // =========================================================================
  // Author — question banks (reuse questions across assessments)
  // =========================================================================

  private get organizationId(): string | undefined {
    return this.commonService.loginedUserInfo?.organization_id ?? undefined;
  }

  /** Open (or close) the import-from-bank panel for an assessment. */
  toggleBankPanel(assessmentId: string): void {
    if (this.bankPanelFor() === assessmentId) {
      this.bankPanelFor.set(null);
      return;
    }
    this.bankPanelFor.set(assessmentId);
    this.selectedBank.set(null);
    this.bankItemSelection.clear();
    this.banksFacade.loadBanks(this.organizationId, this.courseId());
  }

  selectBank(bankId: string): void {
    this.bankItemSelection.clear();
    this.banksFacade
      .detail(bankId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (bank) => {
          this.selectedBank.set(bank);
          this.cdr.markForCheck();
        },
        error: () => this.toast('Could not load the bank', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  toggleBankItem(itemId: string): void {
    if (this.bankItemSelection.has(itemId)) this.bankItemSelection.delete(itemId);
    else this.bankItemSelection.add(itemId);
  }

  isBankItemSelected(itemId: string): boolean {
    return this.bankItemSelection.has(itemId);
  }

  get selectedBankItemCount(): number {
    return this.bankItemSelection.size;
  }

  /** Copy the chosen bank items into the assessment via the assessment engine. */
  importSelected(assessmentId: string): void {
    const bank = this.selectedBank();
    if (!bank?.items?.length) return;
    const chosen = bank.items.filter((it) => this.bankItemSelection.has(it.id));
    if (!chosen.length) {
      this.toast('Select at least one question', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    const base = this.questionsFor(assessmentId).length;
    this.busy.set(true);
    forkJoin(
      chosen.map((it, index) =>
        this.facade.addQuestion(assessmentId, {
          prompt: it.prompt,
          type: it.type as AssessmentQuestionType,
          options: it.options,
          correct: it.correct,
          explanation: it.explanation ?? null,
          points: it.points,
          position: base + index,
        })
      )
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.bankPanelFor.set(null);
          this.bankItemSelection.clear();
          this.loadQuestions(assessmentId);
          this.toast(`Imported ${chosen.length} question(s)`, TOASTER_MESSAGE_TYPE.SUCCESS);
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.busy.set(false);
          this.toast(err?.message ?? 'Could not import questions', TOASTER_MESSAGE_TYPE.ERROR);
        },
      });
  }

  createBank(): void {
    const title = this.newBankTitle.trim();
    if (!title) {
      this.toast('Enter a bank name', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    this.banksFacade
      .create({ title, organizationId: this.organizationId, courseId: this.courseId() })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (bank) => {
          this.newBankTitle = '';
          this.selectBank(bank.id);
          this.toast('Bank created', TOASTER_MESSAGE_TYPE.SUCCESS);
          this.cdr.markForCheck();
        },
        error: (err) =>
          this.toast(err?.message ?? 'Could not create bank', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  /** Save the current new-question draft into a bank, to reuse later. */
  saveDraftToBank(bankId: string): void {
    const q = this.newQuestion;
    if (!q.prompt.trim()) {
      this.toast('Enter a question prompt first', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    const correct =
      q.type === 'short' ? q.correct.map((s) => s.trim()).filter(Boolean) : q.correct;
    if (correct.length === 0) {
      this.toast('Mark at least one correct answer', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    const item: Partial<IQuestionBankItem> = {
      prompt: q.prompt.trim(),
      type: q.type,
      options: q.type === 'short' ? [] : q.options,
      correct,
      explanation: q.explanation.trim() || null,
      points: Number(q.points) || 1,
    };
    this.banksFacade
      .addItem(bankId, item)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          if (this.selectedBank()?.id === bankId) this.selectBank(bankId);
          this.toast('Saved to bank', TOASTER_MESSAGE_TYPE.SUCCESS);
        },
        error: (err) =>
          this.toast(err?.message ?? 'Could not save to bank', TOASTER_MESSAGE_TYPE.ERROR),
      });
  }

  // =========================================================================
  // Helpers
  // =========================================================================

  private blankAssessment() {
    return {
      title: '',
      description: '',
      passMarkPercent: 60,
      timeLimitMinutes: null as number | null,
      maxAttempts: null as number | null,
      shuffleQuestions: false,
      shuffleOptions: false,
      feedbackMode: 'after_submit' as AssessmentFeedbackMode,
    };
  }

  private blankQuestion(): QuestionDraft {
    return {
      prompt: '',
      type: 'single',
      options: [this.blankOption(), this.blankOption()],
      correct: [],
      explanation: '',
      points: 1,
    };
  }

  private blankOption(): { id: string; text: string } {
    return { id: this.uid(), text: '' };
  }

  private uid(): string {
    return 'o-' + Math.random().toString(36).slice(2, 9);
  }

  private toast(message: string, messageType: string): void {
    this.commonService.openToaster({ message, messageType });
  }

  ngOnDestroy(): void {
    this.stopTimer();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
