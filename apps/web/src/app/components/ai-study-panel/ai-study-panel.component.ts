import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import {
  IAiFlashcards,
  IAiGroundedAnswer,
  IAiQuiz,
  IAiTeachBack,
} from '@shared-services/api-service/ai-learning-api.service';
import { AiLearningFacade } from '@shared-services/store/ai-learning/ai-learning.facade';
import { AiAnswerComponent } from '../ai-answer/ai-answer.component';
import { AiLearningInsightsComponent } from '../ai-learning-insights/ai-learning-insights.component';

export interface AiLessonOption {
  id: string;
  label: string;
}

type AiTool = 'tutor' | 'summary' | 'flashcards' | 'quiz' | 'teach_back' | 'progress' | 'class';

/** AI study tools for one course. All answers are grounded in that course's material. */
@Component({
  selector: 'app-ai-study-panel',
  standalone: true,
  imports: [ReactiveFormsModule, AiAnswerComponent, AiLearningInsightsComponent],
  templateUrl: './ai-study-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiStudyPanelComponent {
  private readonly facade = inject(AiLearningFacade);

  readonly courseId = input.required<string>();
  readonly lessons = input<AiLessonOption[]>([]);
  readonly isStaff = input(false);

  readonly tool = signal<AiTool>('tutor');
  readonly busy = signal(false);
  readonly error = signal('');

  readonly tutorAnswer = signal<IAiGroundedAnswer | null>(null);
  readonly summary = signal<IAiGroundedAnswer | null>(null);
  readonly flashcards = signal<IAiFlashcards | null>(null);
  readonly revealed = signal<ReadonlySet<number>>(new Set());
  readonly quiz = signal<IAiQuiz | null>(null);
  readonly picks = signal<Record<number, string>>({});
  readonly checked = signal(false);
  readonly saveMessage = signal('');
  readonly teachBackResult = signal<IAiTeachBack | null>(null);

  readonly tools = computed(() => {
    const base: { id: AiTool; label: string }[] = [
      { id: 'tutor', label: 'Ask the tutor' },
      { id: 'summary', label: 'Summary' },
      { id: 'flashcards', label: 'Flashcards' },
      { id: 'quiz', label: 'Practice quiz' },
      { id: 'teach_back', label: 'Teach-back' },
    ];
    return this.isStaff()
      ? [...base, { id: 'class' as AiTool, label: 'Class insights' }]
      : [...base, { id: 'progress' as AiTool, label: 'My progress' }];
  });

  readonly quizScore = computed(() => {
    const quiz = this.quiz();
    if (!quiz || !this.checked()) return null;
    const picks = this.picks();
    const correct = quiz.questions.filter((q, i) => picks[i] === q.correct[0]).length;
    return { correct, total: quiz.questions.length };
  });

  readonly lesson = new FormControl('', { nonNullable: true });
  readonly question = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(2000)],
  });
  readonly topic = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] });
  readonly explanation = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(40), Validators.maxLength(4000)],
  });

  private get fileId(): string | null {
    return this.lesson.value || null;
  }

  selectTool(tool: AiTool): void {
    this.tool.set(tool);
    this.error.set('');
  }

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
        this.error.set(err?.message || 'The AI request failed. Please try again.');
      },
    });
  }

  askTutor(): void {
    if (this.question.invalid) {
      this.question.markAsTouched();
      return;
    }
    this.run(
      this.facade.askTutor(this.courseId(), this.question.value.trim(), this.fileId),
      (answer) => this.tutorAnswer.set(answer)
    );
  }

  summarize(): void {
    this.run(this.facade.summarize(this.courseId(), this.fileId), (answer) => this.summary.set(answer));
  }

  makeFlashcards(): void {
    this.run(this.facade.generateFlashcards(this.courseId(), this.fileId, 10), (cards) => {
      this.revealed.set(new Set());
      this.flashcards.set(cards);
    });
  }

  toggleCard(index: number): void {
    const next = new Set(this.revealed());
    if (next.has(index)) next.delete(index);
    else next.add(index);
    this.revealed.set(next);
  }

  makeQuiz(): void {
    this.run(this.facade.generateQuiz(this.courseId(), this.fileId, 5), (quiz) => {
      this.picks.set({});
      this.checked.set(false);
      this.saveMessage.set('');
      this.quiz.set(quiz);
    });
  }

  pick(index: number, optionId: string): void {
    if (this.checked()) return;
    this.picks.set({ ...this.picks(), [index]: optionId });
  }

  saveQuiz(): void {
    const quiz = this.quiz();
    if (!quiz) return;
    this.run(this.facade.saveQuiz(this.courseId(), quiz.questions), (result) =>
      this.saveMessage.set(`Saved ${result.saved} questions to “${result.title}”.`)
    );
  }

  submitTeachBack(): void {
    if (this.explanation.invalid) {
      this.explanation.markAsTouched();
      return;
    }
    this.run(
      this.facade.teachBack(
        this.courseId(),
        this.fileId,
        this.topic.value.trim(),
        this.explanation.value.trim()
      ),
      (result) => this.teachBackResult.set(result)
    );
  }

  optionText(index: number, optionId: string | undefined): string {
    return this.quiz()?.questions[index]?.options.find((o) => o.id === optionId)?.text ?? '';
  }
}
