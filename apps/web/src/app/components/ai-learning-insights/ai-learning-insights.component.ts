import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, switchMap } from 'rxjs';
import {
  IAiInstructorInsights,
  IAiLearnerInsights,
  IAiRevisionPlan,
} from '@shared-services/api-service/ai-learning-api.service';
import { AiLearningFacade } from '@shared-services/store/ai-learning/ai-learning.facade';
import { AiAnswerComponent } from '../ai-answer/ai-answer.component';

const GAP_LABELS: Record<string, string> = {
  assessment_below_pass: 'Below pass mark',
  missed_question: 'Missed question',
  lesson_incomplete: 'Unfinished lesson',
};

/**
 * Measured learning insights (from recorded progress and scores) with an
 * optional, clearly labelled AI layer. Learner mode shows the caller's own
 * records; instructor mode shows anonymous class aggregates.
 */
@Component({
  selector: 'app-ai-learning-insights',
  standalone: true,
  imports: [ReactiveFormsModule, AiAnswerComponent],
  templateUrl: './ai-learning-insights.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiLearningInsightsComponent {
  private readonly facade = inject(AiLearningFacade);

  readonly courseId = input.required<string>();
  readonly mode = input<'learner' | 'instructor'>('learner');

  readonly busy = signal(false);
  readonly error = signal('');
  readonly insights = signal<IAiLearnerInsights | null>(null);
  readonly plan = signal<IAiRevisionPlan | null>(null);
  readonly classInsights = signal<IAiInstructorInsights | null>(null);
  readonly showReports = signal(false);

  readonly reports = toSignal(
    toObservable(this.courseId).pipe(switchMap((id) => this.facade.reports$(id))),
    { initialValue: [] }
  );
  readonly gapLabels = GAP_LABELS;

  readonly withAi = new FormControl(false, { nonNullable: true });
  readonly planForm = new FormGroup({
    days: new FormControl(7, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(30)],
    }),
    minutesPerDay: new FormControl(30, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(10), Validators.max(240)],
    }),
  });

  readonly hasGaps = computed(() => (this.insights()?.measured.knowledgeGaps.length ?? 0) > 0);

  private run<T>(request: Observable<T>, done: (value: T) => void): void {
    this.busy.set(true);
    this.error.set('');
    request.subscribe({
      next: (value) => {
        this.busy.set(false);
        done(value);
      },
      error: (err: { message?: string }) => {
        this.busy.set(false);
        this.error.set(err?.message || 'Could not load insights. Please try again.');
      },
    });
  }

  loadInsights(): void {
    this.run(this.facade.loadInsights(this.courseId(), this.withAi.value), (v) => this.insights.set(v));
  }

  buildPlan(): void {
    if (this.planForm.invalid) {
      this.planForm.markAllAsTouched();
      return;
    }
    const { days, minutesPerDay } = this.planForm.getRawValue();
    this.run(
      this.facade.buildRevisionPlan(this.courseId(), days, minutesPerDay, this.withAi.value),
      (v) => this.plan.set(v)
    );
  }

  loadClassInsights(): void {
    this.run(this.facade.loadInstructorInsights(this.courseId(), this.withAi.value), (v) =>
      this.classInsights.set(v)
    );
  }

  toggleReports(): void {
    const next = !this.showReports();
    this.showReports.set(next);
    if (next) this.run(this.facade.loadReports(this.courseId()), () => undefined);
  }

  aiStatusText(status: string): string {
    return status === 'unavailable'
      ? 'AI suggestions are unavailable right now; measured results are still shown.'
      : '';
  }
}
