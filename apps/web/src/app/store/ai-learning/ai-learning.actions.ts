import { createActionGroup, props } from '@ngrx/store';
import {
  IAiFeedbackInput,
  IAiFeedbackReport,
  IAiFlashcards,
  IAiGroundedAnswer,
  IAiInstructorInsights,
  IAiLearnerInsights,
  IAiQuiz,
  IAiQuizQuestion,
  IAiRevisionPlan,
  IAiTeachBack,
} from '@web-app/services/api-service/ai-learning-api.service';

export const AiLearningActions = createActionGroup({
  source: 'AI Learning',
  events: {
    'Ask Tutor': props<{ courseId: string; question: string; fileId: string | null }>(),
    'Ask Tutor Success': props<{ answer: IAiGroundedAnswer }>(),
    'Ask Tutor Failure': props<{ error: string }>(),

    'Summarize': props<{ courseId: string; fileId: string | null }>(),
    'Summarize Success': props<{ answer: IAiGroundedAnswer }>(),
    'Summarize Failure': props<{ error: string }>(),

    'Generate Quiz': props<{ courseId: string; fileId: string | null; count: number }>(),
    'Generate Quiz Success': props<{ quiz: IAiQuiz }>(),
    'Generate Quiz Failure': props<{ error: string }>(),

    'Save Quiz': props<{ courseId: string; questions: IAiQuizQuestion[] }>(),
    'Save Quiz Success': props<{ result: { bankId: string; title: string; saved: number } }>(),
    'Save Quiz Failure': props<{ error: string }>(),

    'Generate Flashcards': props<{ courseId: string; fileId: string | null; count: number }>(),
    'Generate Flashcards Success': props<{ flashcards: IAiFlashcards }>(),
    'Generate Flashcards Failure': props<{ error: string }>(),

    'Explain Answer': props<{ attemptId: string; questionId: string }>(),
    'Explain Answer Success': props<{ questionId: string; answer: IAiGroundedAnswer }>(),
    'Explain Answer Failure': props<{ error: string }>(),

    'Teach Back': props<{
      courseId: string;
      fileId: string | null;
      topic: string;
      explanation: string;
    }>(),
    'Teach Back Success': props<{ evaluation: IAiTeachBack }>(),
    'Teach Back Failure': props<{ error: string }>(),

    'Load Insights': props<{ courseId: string; withAi: boolean }>(),
    'Load Insights Success': props<{ insights: IAiLearnerInsights }>(),
    'Load Insights Failure': props<{ error: string }>(),

    'Build Revision Plan': props<{
      courseId: string;
      days: number;
      minutesPerDay: number;
      withAi: boolean;
    }>(),
    'Build Revision Plan Success': props<{ plan: IAiRevisionPlan }>(),
    'Build Revision Plan Failure': props<{ error: string }>(),

    'Load Instructor Insights': props<{ courseId: string; withAi: boolean }>(),
    'Load Instructor Insights Success': props<{ insights: IAiInstructorInsights }>(),
    'Load Instructor Insights Failure': props<{ error: string }>(),

    'Report Response': props<{ input: IAiFeedbackInput }>(),
    'Report Response Success': props<{ report: IAiFeedbackReport }>(),
    'Report Response Failure': props<{ error: string }>(),

    'Load Reports': props<{ courseId: string }>(),
    'Load Reports Success': props<{ courseId: string; reports: IAiFeedbackReport[] }>(),
    'Load Reports Failure': props<{ error: string }>(),
  },
});
