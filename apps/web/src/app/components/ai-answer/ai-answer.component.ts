import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AiFeature,
  AiFeedbackReason,
  IAiCitation,
} from '@shared-services/api-service/ai-learning-api.service';
import { AiLearningFacade } from '@shared-services/store/ai-learning/ai-learning.facade';

const REASONS: { value: AiFeedbackReason; label: string }[] = [
  { value: 'incorrect', label: 'Incorrect' },
  { value: 'not_grounded', label: 'Not supported by the course' },
  { value: 'unsuitable', label: 'Unsuitable' },
  { value: 'unsafe', label: 'Unsafe' },
  { value: 'other', label: 'Other' },
];

/**
 * Renders AI output with its "AI-generated" label, cited course sources, the
 * accuracy notice, and a control to report the response.
 */
@Component({
  selector: 'app-ai-answer',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './ai-answer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiAnswerComponent {
  private readonly facade = inject(AiLearningFacade);

  readonly feature = input.required<AiFeature>();
  readonly courseId = input<string | null>(null);
  readonly text = input('');
  readonly citations = input<IAiCitation[]>([]);
  readonly notice = input('');
  readonly grounded = input(true);

  readonly reasons = REASONS;
  readonly reporting = signal(false);
  readonly submitting = signal(false);
  readonly reported = signal(false);
  readonly reportError = signal('');

  readonly reportForm = new FormGroup({
    reason: new FormControl<AiFeedbackReason>('incorrect', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    comment: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(1000)] }),
  });

  sourceLabel(c: IAiCitation): string {
    return c.kind === 'course' ? 'Course overview' : `${c.chapterTitle ?? ''} › ${c.fileName ?? ''}`;
  }

  submitReport(): void {
    if (this.reportForm.invalid) return;
    const { reason, comment } = this.reportForm.getRawValue();
    this.submitting.set(true);
    this.reportError.set('');
    this.facade
      .reportResponse({
        courseId: this.courseId(),
        feature: this.feature(),
        reason,
        comment: comment.trim() || undefined,
        responseExcerpt: this.text().slice(0, 2000) || undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.reporting.set(false);
          this.reported.set(true);
        },
        error: (err: { message?: string }) => {
          this.submitting.set(false);
          this.reportError.set(err?.message || 'Could not send the report');
        },
      });
  }
}
