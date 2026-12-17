import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of, switchMap } from 'rxjs';
import { AiLearningApiService } from '@web-app/services/api-service/ai-learning-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { AiLearningActions } from './ai-learning.actions';

@Injectable()
export class AiLearningEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(AiLearningApiService);

  askTutor$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.askTutor),
      switchMap(({ courseId, question, fileId }) =>
        this.api.tutor(courseId, question, fileId).pipe(
          map((answer) => AiLearningActions.askTutorSuccess({ answer })),
          catchError((e) => of(AiLearningActions.askTutorFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  summarize$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.summarize),
      switchMap(({ courseId, fileId }) =>
        this.api.summary(courseId, fileId).pipe(
          map((answer) => AiLearningActions.summarizeSuccess({ answer })),
          catchError((e) => of(AiLearningActions.summarizeFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  generateQuiz$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.generateQuiz),
      switchMap(({ courseId, fileId, count }) =>
        this.api.quiz(courseId, fileId, count).pipe(
          map((quiz) => AiLearningActions.generateQuizSuccess({ quiz })),
          catchError((e) => of(AiLearningActions.generateQuizFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  saveQuiz$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.saveQuiz),
      exhaustMap(({ courseId, questions }) =>
        this.api.saveQuiz(courseId, questions).pipe(
          map((result) => AiLearningActions.saveQuizSuccess({ result })),
          catchError((e) => of(AiLearningActions.saveQuizFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  generateFlashcards$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.generateFlashcards),
      switchMap(({ courseId, fileId, count }) =>
        this.api.flashcards(courseId, fileId, count).pipe(
          map((flashcards) => AiLearningActions.generateFlashcardsSuccess({ flashcards })),
          catchError((e) =>
            of(AiLearningActions.generateFlashcardsFailure({ error: getErrorMessage(e) }))
          )
        )
      )
    )
  );

  explainAnswer$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.explainAnswer),
      mergeMap(({ attemptId, questionId }) =>
        this.api.explain(attemptId, questionId).pipe(
          map((answer) => AiLearningActions.explainAnswerSuccess({ questionId, answer })),
          catchError((e) => of(AiLearningActions.explainAnswerFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  teachBack$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.teachBack),
      switchMap(({ courseId, fileId, topic, explanation }) =>
        this.api.teachBack(courseId, fileId, topic, explanation).pipe(
          map((evaluation) => AiLearningActions.teachBackSuccess({ evaluation })),
          catchError((e) => of(AiLearningActions.teachBackFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  loadInsights$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.loadInsights),
      switchMap(({ courseId, withAi }) =>
        this.api.insights(courseId, withAi).pipe(
          map((insights) => AiLearningActions.loadInsightsSuccess({ insights })),
          catchError((e) => of(AiLearningActions.loadInsightsFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );

  buildRevisionPlan$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.buildRevisionPlan),
      switchMap(({ courseId, days, minutesPerDay, withAi }) =>
        this.api.revisionPlan(courseId, days, minutesPerDay, withAi).pipe(
          map((plan) => AiLearningActions.buildRevisionPlanSuccess({ plan })),
          catchError((e) =>
            of(AiLearningActions.buildRevisionPlanFailure({ error: getErrorMessage(e) }))
          )
        )
      )
    )
  );

  loadInstructorInsights$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.loadInstructorInsights),
      switchMap(({ courseId, withAi }) =>
        this.api.instructorInsights(courseId, withAi).pipe(
          map((insights) => AiLearningActions.loadInstructorInsightsSuccess({ insights })),
          catchError((e) =>
            of(AiLearningActions.loadInstructorInsightsFailure({ error: getErrorMessage(e) }))
          )
        )
      )
    )
  );

  reportResponse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.reportResponse),
      exhaustMap(({ input }) =>
        this.api.reportFeedback(input).pipe(
          map((report) => AiLearningActions.reportResponseSuccess({ report })),
          catchError((e) =>
            of(AiLearningActions.reportResponseFailure({ error: getErrorMessage(e) }))
          )
        )
      )
    )
  );

  loadReports$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AiLearningActions.loadReports),
      switchMap(({ courseId }) =>
        this.api.listFeedback(courseId).pipe(
          map((reports) => AiLearningActions.loadReportsSuccess({ courseId, reports })),
          catchError((e) => of(AiLearningActions.loadReportsFailure({ error: getErrorMessage(e) })))
        )
      )
    )
  );
}
