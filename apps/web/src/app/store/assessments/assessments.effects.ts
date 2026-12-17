import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of, switchMap } from 'rxjs';
import { AssessmentsApiService } from '@web-app/services/api-service/assessments-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { AssessmentsActions } from './assessments.actions';

@Injectable()
export class AssessmentsEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(AssessmentsApiService);

  loadByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadByCourse),
      switchMap(({ courseId, scope }) =>
        this.api.listByCourse(courseId, scope).pipe(
          map((assessments) => AssessmentsActions.loadByCourseSuccess({ assessments })),
          catchError((error) =>
            of(AssessmentsActions.loadByCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadMyAttempts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadMyAttempts),
      switchMap(({ userId, courseId }) =>
        this.api.myAttempts(userId, courseId).pipe(
          map((attempts) => AssessmentsActions.loadMyAttemptsSuccess({ attempts })),
          catchError((error) =>
            of(AssessmentsActions.loadMyAttemptsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  detail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.detail),
      mergeMap(({ id }) =>
        this.api.getDetail(id).pipe(
          map((assessment) => AssessmentsActions.detailSuccess({ assessment })),
          catchError((error) =>
            of(AssessmentsActions.detailFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  create$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.create),
      mergeMap(({ payload }) =>
        this.api.create(payload).pipe(
          map((assessment) => AssessmentsActions.createSuccess({ assessment })),
          catchError((error) =>
            of(AssessmentsActions.createFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  update$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.update),
      mergeMap(({ id, payload }) =>
        this.api.update(id, payload).pipe(
          map((assessment) => AssessmentsActions.updateSuccess({ assessment })),
          catchError((error) =>
            of(AssessmentsActions.updateFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  remove$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.remove),
      mergeMap(({ id }) =>
        this.api.remove(id).pipe(
          map((res) => AssessmentsActions.removeSuccess({ id: res.id })),
          catchError((error) =>
            of(AssessmentsActions.removeFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  addQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.addQuestion),
      mergeMap(({ assessmentId, question }) =>
        this.api.addQuestion(assessmentId, question).pipe(
          map((q) => AssessmentsActions.addQuestionSuccess({ question: q })),
          catchError((error) =>
            of(AssessmentsActions.addQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  updateQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.updateQuestion),
      mergeMap(({ questionId, question }) =>
        this.api.updateQuestion(questionId, question).pipe(
          map((q) => AssessmentsActions.updateQuestionSuccess({ question: q })),
          catchError((error) =>
            of(AssessmentsActions.updateQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteQuestion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.deleteQuestion),
      mergeMap(({ questionId }) =>
        this.api.deleteQuestion(questionId).pipe(
          map((res) => AssessmentsActions.deleteQuestionSuccess({ id: res.id })),
          catchError((error) =>
            of(AssessmentsActions.deleteQuestionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  startAttempt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.startAttempt),
      mergeMap(({ assessmentId, userId, courseId }) =>
        this.api.startAttempt(assessmentId, userId, courseId).pipe(
          map((session) => AssessmentsActions.startAttemptSuccess({ session })),
          catchError((error) =>
            of(AssessmentsActions.startAttemptFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  submitAttempt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.submitAttempt),
      mergeMap(({ attemptId, userId, answers }) =>
        this.api.submitAttempt(attemptId, userId, answers).pipe(
          map((result) => AssessmentsActions.submitAttemptSuccess({ result })),
          catchError((error) =>
            of(AssessmentsActions.submitAttemptFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  reviewAttempt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.reviewAttempt),
      mergeMap(({ attemptId, userId }) =>
        this.api.reviewAttempt(attemptId, userId).pipe(
          map((result) => AssessmentsActions.reviewAttemptSuccess({ result })),
          catchError((error) =>
            of(AssessmentsActions.reviewAttemptFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  report$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.report),
      mergeMap(({ id }) =>
        this.api.getReport(id).pipe(
          map((report) => AssessmentsActions.reportSuccess({ report })),
          catchError((error) =>
            of(AssessmentsActions.reportFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadSubmissions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadSubmissions),
      mergeMap(({ assessmentId }) =>
        this.api.getSubmissions(assessmentId).pipe(
          map((submissions) => AssessmentsActions.loadSubmissionsSuccess({ submissions })),
          catchError((error) =>
            of(AssessmentsActions.loadSubmissionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAttemptDetail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadAttemptDetail),
      mergeMap(({ attemptId }) =>
        this.api.getAttemptDetail(attemptId).pipe(
          map((detail) => AssessmentsActions.loadAttemptDetailSuccess({ detail })),
          catchError((error) =>
            of(AssessmentsActions.loadAttemptDetailFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveFeedback$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.saveFeedback),
      mergeMap(({ attemptId, note }) =>
        this.api.saveFeedback(attemptId, note).pipe(
          map((feedback) => AssessmentsActions.saveFeedbackSuccess({ feedback })),
          catchError((error) =>
            of(AssessmentsActions.saveFeedbackFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadMine$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadMine),
      mergeMap(() =>
        this.api.listMine().pipe(
          map((assessments) => AssessmentsActions.loadMineSuccess({ assessments })),
          catchError((error) =>
            of(AssessmentsActions.loadMineFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadMyAttemptsFor$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AssessmentsActions.loadMyAttemptsFor),
      mergeMap(({ assessmentId }) =>
        this.api.myAttemptsFor(assessmentId).pipe(
          map((attempts) => AssessmentsActions.loadMyAttemptsForSuccess({ attempts })),
          catchError((error) =>
            of(AssessmentsActions.loadMyAttemptsForFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
