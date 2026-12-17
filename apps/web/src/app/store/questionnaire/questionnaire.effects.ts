import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { QuestionnaireApiService } from '@web-app/services/api-service/questionnaire-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { QuestionnaireActions } from './questionnaire.actions';

@Injectable()
export class QuestionnaireEffects {
  private readonly actions$ = inject(Actions);
  private readonly questionnaireApi = inject(QuestionnaireApiService);

  loadQuestions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadQuestions),
      switchMap(({ courseId }) =>
        this.questionnaireApi.geAllQuestions(courseId).pipe(
          map((questions) => QuestionnaireActions.loadQuestionsSuccess({ questions })),
          catchError((error) =>
            of(QuestionnaireActions.loadQuestionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  createQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.createQuestion),
      exhaustMap(({ data }) =>
        this.questionnaireApi.createQuestion(data).pipe(
          map((question) => QuestionnaireActions.createQuestionSuccess({ question })),
          catchError((error) =>
            of(QuestionnaireActions.createQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  updateQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.updateQuestion),
      exhaustMap(({ questionId, data }) =>
        this.questionnaireApi.updateQuestion(questionId, data).pipe(
          map((question) => QuestionnaireActions.updateQuestionSuccess({ question })),
          catchError((error) =>
            of(QuestionnaireActions.updateQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.deleteQuestion),
      exhaustMap(({ questionId }) =>
        this.questionnaireApi.deleteQuestion(questionId).pipe(
          map((response) => QuestionnaireActions.deleteQuestionSuccess({ response })),
          catchError((error) =>
            of(QuestionnaireActions.deleteQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  submitAnswers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.submitAnswers),
      exhaustMap(({ payload }) =>
        this.questionnaireApi.submitAnswers(payload).pipe(
          map((response) => QuestionnaireActions.submitAnswersSuccess({ response })),
          catchError((error) =>
            of(QuestionnaireActions.submitAnswersFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  updateAnswers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.updateAnswers),
      exhaustMap(({ payload }) =>
        this.questionnaireApi.updateAnswers(payload).pipe(
          map((response) => QuestionnaireActions.updateAnswersSuccess({ response })),
          catchError((error) =>
            of(QuestionnaireActions.updateAnswersFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadSubmittedAnswers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadSubmittedAnswers),
      switchMap(() =>
        this.questionnaireApi.getSubmittedAnswers().pipe(
          map((answers) => QuestionnaireActions.loadSubmittedAnswersSuccess({ answers })),
          catchError((error) =>
            of(QuestionnaireActions.loadSubmittedAnswersFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadStudentAnswersByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadStudentAnswersByCourse),
      switchMap(({ courseId, submittedBy }) =>
        this.questionnaireApi.getStudentAnswersByCourse(courseId, submittedBy).pipe(
          map((answers) => QuestionnaireActions.loadStudentAnswersByCourseSuccess({ answers })),
          catchError((error) =>
            of(
              QuestionnaireActions.loadStudentAnswersByCourseFailure({
                error: getErrorMessage(error),
              })
            )
          )
        )
      )
    )
  );

  loadAnswersByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadAnswersByCourse),
      switchMap(({ courseId, submittedBy }) =>
        this.questionnaireApi.getAnswersByCourse(courseId, submittedBy).pipe(
          map((answers) => QuestionnaireActions.loadAnswersByCourseSuccess({ answers })),
          catchError((error) =>
            of(QuestionnaireActions.loadAnswersByCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAnswerHistory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadAnswerHistory),
      switchMap(({ courseId, submittedBy }) =>
        this.questionnaireApi.getAnswerHistory(courseId, submittedBy).pipe(
          map((history) => QuestionnaireActions.loadAnswerHistorySuccess({ history })),
          catchError((error) =>
            of(QuestionnaireActions.loadAnswerHistoryFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  publishAnswerFeedback$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.publishAnswerFeedback),
      exhaustMap(({ studentUserId, payload }) =>
        this.questionnaireApi.publishAnswerFeedback(studentUserId, payload).pipe(
          map((response) => QuestionnaireActions.publishAnswerFeedbackSuccess({ response })),
          catchError((error) =>
            of(QuestionnaireActions.publishAnswerFeedbackFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAnswerFeedback$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadAnswerFeedback),
      switchMap(({ studentUserId, courseId }) =>
        this.questionnaireApi.getAnswerFeedback(studentUserId, courseId).pipe(
          map((feedback) => QuestionnaireActions.loadAnswerFeedbackSuccess({ feedback })),
          catchError((error) =>
            of(QuestionnaireActions.loadAnswerFeedbackFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAnswerFeedbackHistory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionnaireActions.loadAnswerFeedbackHistory),
      switchMap(({ studentUserId, courseId }) =>
        this.questionnaireApi.getAnswerFeedbackHistory(studentUserId, courseId).pipe(
          map((history) => QuestionnaireActions.loadAnswerFeedbackHistorySuccess({ history })),
          catchError((error) =>
            of(
              QuestionnaireActions.loadAnswerFeedbackHistoryFailure({
                error: getErrorMessage(error),
              })
            )
          )
        )
      )
    )
  );
}
