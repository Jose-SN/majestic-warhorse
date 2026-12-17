import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { IAttemptResult, IMyAssessment, IMyAttempt } from '@shared-services/api-service/assessments-api.service';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { plural } from '@web-app/pages/learning-shared/person.utils';
import { answerText, percent } from '@web-app/pages/learning-shared/assessment-display';

type CardState = 'new' | 'in-progress' | 'passed' | 'failed';

/**
 * A student's assessments: what they can take, how many attempts remain, and
 * the history of past attempts with the instructor's notes. Starting or
 * retaking opens the course's Quizzes tab, where the quiz is taken.
 */
@Component({
  selector: 'app-my-assessments',
  imports: [RouterLink],
  templateUrl: './my-assessments.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyAssessmentsComponent implements OnInit {
  private readonly facade = inject(AssessmentsFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly percent = percent;
  readonly answerText = answerText;

  readonly assessments = signal<IMyAssessment[] | null>(null);
  readonly error = signal<string | null>(null);

  readonly selectedId = signal<string | null>(null);
  readonly attempts = signal<IMyAttempt[]>([]);
  readonly selectedAttemptId = signal<string | null>(null);
  readonly review = signal<IAttemptResult | null>(null);
  readonly historyLoading = signal(false);
  readonly historyError = signal<string | null>(null);

  readonly selected = computed(() => this.assessments()?.find((a) => a.assessmentId === this.selectedId()) ?? null);
  readonly selectedAttempt = computed(() => this.attempts().find((a) => a.id === this.selectedAttemptId()) ?? null);

  /** Mean of the best score on each assessment the student has attempted. */
  readonly averageScore = computed(() => {
    const scores = (this.assessments() ?? []).map((a) => a.bestScorePercent).filter((s): s is number => s !== null);
    return scores.length ? scores.reduce((sum, s) => sum + s, 0) / scores.length : null;
  });

  private get userId(): string {
    return this.commonService.loginedUserInfo?.id ?? '';
  }

  ngOnInit(): void {
    this.facade
      .mine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.assessments.set(list);
          const first = list.find((a) => a.lastAttemptId);
          if (first) this.selectAssessment(first.assessmentId);
        },
        error: (err) => this.error.set(err?.message ?? 'Could not load your assessments.'),
      });
  }

  selectAssessment(assessmentId: string): void {
    this.selectedId.set(assessmentId);
    this.attempts.set([]);
    this.review.set(null);
    this.selectedAttemptId.set(null);
    this.historyError.set(null);
    this.historyLoading.set(true);
    this.facade
      .myAttemptsFor(assessmentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (attempts) => {
          // Ignore a slow answer for an assessment the student has since left.
          if (this.selectedId() !== assessmentId) return;
          this.attempts.set(attempts);
          this.historyLoading.set(false);
          const latest = attempts[attempts.length - 1];
          if (latest) this.selectAttempt(latest.id);
        },
        error: () => {
          this.historyLoading.set(false);
          this.historyError.set('Could not load your attempts.');
        },
      });
  }

  selectAttempt(attemptId: string): void {
    this.selectedAttemptId.set(attemptId);
    this.review.set(null);
    this.facade
      .reviewAttempt(attemptId, this.userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (this.selectedAttemptId() === attemptId) this.review.set(result);
        },
        error: () => this.historyError.set('Could not load that attempt.'),
      });
  }

  isLatest(attempt: IMyAttempt): boolean {
    const list = this.attempts();
    return list[list.length - 1]?.id === attempt.id;
  }

  state(a: IMyAssessment): CardState {
    if (a.inProgress) return 'in-progress';
    if (a.bestScorePercent === null) return 'new';
    return a.passed ? 'passed' : 'failed';
  }

  noAttemptsLeft(a: IMyAssessment): boolean {
    return a.maxAttempts !== null && a.attemptsUsed >= a.maxAttempts;
  }

  attemptsLine(a: IMyAssessment): string {
    return a.maxAttempts === null
      ? plural(a.attemptsUsed, 'attempt') + ' used'
      : `${a.attemptsUsed} of ${a.maxAttempts} attempts used`;
  }

  detailLine(a: IMyAssessment): string {
    const parts = [a.courseTitle || 'Untitled course', plural(a.questionCount, 'question')];
    if (a.timeLimitSeconds) parts.push(`${Math.max(1, Math.round(a.timeLimitSeconds / 60))} min`);
    return parts.join(' · ');
  }
}
