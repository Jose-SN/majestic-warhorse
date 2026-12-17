import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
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
import { runAction } from '@web-app/store/shared/facade-runner';
import { AiLearningActions as A } from './ai-learning.actions';
import { selectAiReportsByCourse } from './ai-learning.selectors';

/** Entry point for AI-powered learning (tutor, study aids, insights, reports). */
@Injectable({ providedIn: 'root' })
export class AiLearningFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  reports$(courseId: string): Observable<IAiFeedbackReport[]> {
    return this.store.select(selectAiReportsByCourse(courseId));
  }

  askTutor(courseId: string, question: string, fileId: string | null = null) {
    return runAction<IAiGroundedAnswer>(
      this.store,
      this.actions$,
      A.askTutor({ courseId, question, fileId }),
      A.askTutorSuccess.type,
      A.askTutorFailure.type,
      (a) => a['answer'] as IAiGroundedAnswer
    );
  }

  summarize(courseId: string, fileId: string | null = null) {
    return runAction<IAiGroundedAnswer>(
      this.store,
      this.actions$,
      A.summarize({ courseId, fileId }),
      A.summarizeSuccess.type,
      A.summarizeFailure.type,
      (a) => a['answer'] as IAiGroundedAnswer
    );
  }

  generateQuiz(courseId: string, fileId: string | null, count: number) {
    return runAction<IAiQuiz>(
      this.store,
      this.actions$,
      A.generateQuiz({ courseId, fileId, count }),
      A.generateQuizSuccess.type,
      A.generateQuizFailure.type,
      (a) => a['quiz'] as IAiQuiz
    );
  }

  saveQuiz(courseId: string, questions: IAiQuizQuestion[]) {
    return runAction<{ bankId: string; title: string; saved: number }>(
      this.store,
      this.actions$,
      A.saveQuiz({ courseId, questions }),
      A.saveQuizSuccess.type,
      A.saveQuizFailure.type,
      (a) => a['result'] as { bankId: string; title: string; saved: number }
    );
  }

  generateFlashcards(courseId: string, fileId: string | null, count: number) {
    return runAction<IAiFlashcards>(
      this.store,
      this.actions$,
      A.generateFlashcards({ courseId, fileId, count }),
      A.generateFlashcardsSuccess.type,
      A.generateFlashcardsFailure.type,
      (a) => a['flashcards'] as IAiFlashcards
    );
  }

  explainAnswer(attemptId: string, questionId: string) {
    return runAction<IAiGroundedAnswer>(
      this.store,
      this.actions$,
      A.explainAnswer({ attemptId, questionId }),
      A.explainAnswerSuccess.type,
      A.explainAnswerFailure.type,
      (a) => a['answer'] as IAiGroundedAnswer
    );
  }

  teachBack(courseId: string, fileId: string | null, topic: string, explanation: string) {
    return runAction<IAiTeachBack>(
      this.store,
      this.actions$,
      A.teachBack({ courseId, fileId, topic, explanation }),
      A.teachBackSuccess.type,
      A.teachBackFailure.type,
      (a) => a['evaluation'] as IAiTeachBack
    );
  }

  loadInsights(courseId: string, withAi: boolean) {
    return runAction<IAiLearnerInsights>(
      this.store,
      this.actions$,
      A.loadInsights({ courseId, withAi }),
      A.loadInsightsSuccess.type,
      A.loadInsightsFailure.type,
      (a) => a['insights'] as IAiLearnerInsights
    );
  }

  buildRevisionPlan(courseId: string, days: number, minutesPerDay: number, withAi: boolean) {
    return runAction<IAiRevisionPlan>(
      this.store,
      this.actions$,
      A.buildRevisionPlan({ courseId, days, minutesPerDay, withAi }),
      A.buildRevisionPlanSuccess.type,
      A.buildRevisionPlanFailure.type,
      (a) => a['plan'] as IAiRevisionPlan
    );
  }

  loadInstructorInsights(courseId: string, withAi: boolean) {
    return runAction<IAiInstructorInsights>(
      this.store,
      this.actions$,
      A.loadInstructorInsights({ courseId, withAi }),
      A.loadInstructorInsightsSuccess.type,
      A.loadInstructorInsightsFailure.type,
      (a) => a['insights'] as IAiInstructorInsights
    );
  }

  reportResponse(input: IAiFeedbackInput) {
    return runAction<IAiFeedbackReport>(
      this.store,
      this.actions$,
      A.reportResponse({ input }),
      A.reportResponseSuccess.type,
      A.reportResponseFailure.type,
      (a) => a['report'] as IAiFeedbackReport
    );
  }

  loadReports(courseId: string) {
    return runAction<IAiFeedbackReport[]>(
      this.store,
      this.actions$,
      A.loadReports({ courseId }),
      A.loadReportsSuccess.type,
      A.loadReportsFailure.type,
      (a) => a['reports'] as IAiFeedbackReport[]
    );
  }
}
