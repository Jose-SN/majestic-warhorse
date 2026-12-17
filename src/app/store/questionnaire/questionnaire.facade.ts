import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { IQuestion, IQuestionCreate } from 'src/app/pages/questionnaire/model/question.model';
import {
  AnswerFeedbackApiResponse,
  AnswerFeedbackHistoryItem,
  AnswerFeedbackPayload,
  AnswerFeedbackResponseData,
} from 'src/app/pages/questionnaire/model/answer-feedback.model';
import {
  AnswerHistoryItem,
  AnswerSavePayload,
  AnswerUpdatePayload,
} from 'src/app/pages/questionnaire/model/answer.model';
import { runAction } from 'src/app/store/shared/facade-runner';
import { QuestionnaireActions } from './questionnaire.actions';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Entry point for the questionnaire slice. Mirrors `QuestionnaireApiService`. */
@Injectable({ providedIn: 'root' })
export class QuestionnaireFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  geAllQuestions(courseId?: string): Observable<IQuestion[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadQuestions({ courseId }),
      QuestionnaireActions.loadQuestionsSuccess.type,
      QuestionnaireActions.loadQuestionsFailure.type,
      (action) => (action['questions'] as IQuestion[]) || []
    );
  }

  getQuestionsByCourse(courseId: string): Observable<IQuestion[]> {
    return this.geAllQuestions(courseId);
  }

  createQuestion(data: IQuestionCreate): Observable<IQuestion> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.createQuestion({ data }),
      QuestionnaireActions.createQuestionSuccess.type,
      QuestionnaireActions.createQuestionFailure.type,
      (action) => action['question'] as IQuestion
    );
  }

  updateQuestion(questionId: string, data: Partial<IQuestionCreate>): Observable<IQuestion> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.updateQuestion({ questionId, data }),
      QuestionnaireActions.updateQuestionSuccess.type,
      QuestionnaireActions.updateQuestionFailure.type,
      (action) => action['question'] as IQuestion
    );
  }

  deleteQuestion(questionId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.deleteQuestion({ questionId }),
      QuestionnaireActions.deleteQuestionSuccess.type,
      QuestionnaireActions.deleteQuestionFailure.type,
      (action) => action['response']
    );
  }

  submitAnswers(payload: AnswerSavePayload[]): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.submitAnswers({ payload }),
      QuestionnaireActions.submitAnswersSuccess.type,
      QuestionnaireActions.submitAnswersFailure.type,
      (action) => action['response']
    );
  }

  updateAnswers(payload: AnswerUpdatePayload[]): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.updateAnswers({ payload }),
      QuestionnaireActions.updateAnswersSuccess.type,
      QuestionnaireActions.updateAnswersFailure.type,
      (action) => action['response']
    );
  }

  getSubmittedAnswers(): Observable<any[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadSubmittedAnswers(),
      QuestionnaireActions.loadSubmittedAnswersSuccess.type,
      QuestionnaireActions.loadSubmittedAnswersFailure.type,
      (action) => (action['answers'] as any[]) || []
    );
  }

  getStudentAnswersByCourse(courseId: string, submittedBy: string): Observable<any[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadStudentAnswersByCourse({ courseId, submittedBy }),
      QuestionnaireActions.loadStudentAnswersByCourseSuccess.type,
      QuestionnaireActions.loadStudentAnswersByCourseFailure.type,
      (action) => (action['answers'] as any[]) || []
    );
  }

  getAnswersByCourse(courseId: string, submittedBy?: string): Observable<any[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadAnswersByCourse({ courseId, submittedBy }),
      QuestionnaireActions.loadAnswersByCourseSuccess.type,
      QuestionnaireActions.loadAnswersByCourseFailure.type,
      (action) => (action['answers'] as any[]) || []
    );
  }

  getAnswerHistory(courseId: string, submittedBy: string): Observable<AnswerHistoryItem[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadAnswerHistory({ courseId, submittedBy }),
      QuestionnaireActions.loadAnswerHistorySuccess.type,
      QuestionnaireActions.loadAnswerHistoryFailure.type,
      (action) => (action['history'] as AnswerHistoryItem[]) || []
    );
  }

  publishAnswerFeedback(
    studentUserId: string,
    payload: AnswerFeedbackPayload
  ): Observable<AnswerFeedbackApiResponse> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.publishAnswerFeedback({ studentUserId, payload }),
      QuestionnaireActions.publishAnswerFeedbackSuccess.type,
      QuestionnaireActions.publishAnswerFeedbackFailure.type,
      (action) => action['response'] as AnswerFeedbackApiResponse
    );
  }

  getAnswerFeedback(
    studentUserId: string,
    courseId: string
  ): Observable<AnswerFeedbackResponseData | null> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadAnswerFeedback({ studentUserId, courseId }),
      QuestionnaireActions.loadAnswerFeedbackSuccess.type,
      QuestionnaireActions.loadAnswerFeedbackFailure.type,
      (action) => (action['feedback'] as AnswerFeedbackResponseData | null) ?? null
    );
  }

  getAnswerFeedbackHistory(
    studentUserId: string,
    courseId: string
  ): Observable<AnswerFeedbackHistoryItem[]> {
    return runAction(
      this.store,
      this.actions$,
      QuestionnaireActions.loadAnswerFeedbackHistory({ studentUserId, courseId }),
      QuestionnaireActions.loadAnswerFeedbackHistorySuccess.type,
      QuestionnaireActions.loadAnswerFeedbackHistoryFailure.type,
      (action) => (action['history'] as AnswerFeedbackHistoryItem[]) || []
    );
  }
}
