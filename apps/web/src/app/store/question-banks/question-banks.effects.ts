import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of, switchMap } from 'rxjs';
import { QuestionBanksApiService } from '@web-app/services/api-service/question-banks-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { QuestionBanksActions } from './question-banks.actions';

@Injectable()
export class QuestionBanksEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(QuestionBanksApiService);

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionBanksActions.load),
      switchMap(({ organizationId, courseId }) =>
        this.api.list(organizationId, courseId).pipe(
          map((banks) => QuestionBanksActions.loadSuccess({ banks })),
          catchError((error) =>
            of(QuestionBanksActions.loadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  detail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionBanksActions.detail),
      switchMap(({ id }) =>
        this.api.getDetail(id).pipe(
          map((bank) => QuestionBanksActions.detailSuccess({ bank })),
          catchError((error) =>
            of(QuestionBanksActions.detailFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  create$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionBanksActions.create),
      mergeMap(({ input }) =>
        this.api.create(input).pipe(
          map((bank) => QuestionBanksActions.createSuccess({ bank })),
          catchError((error) =>
            of(QuestionBanksActions.createFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  remove$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionBanksActions.remove),
      mergeMap(({ id }) =>
        this.api.remove(id).pipe(
          map(() => QuestionBanksActions.removeSuccess({ id })),
          catchError((error) =>
            of(QuestionBanksActions.removeFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  addItem$ = createEffect(() =>
    this.actions$.pipe(
      ofType(QuestionBanksActions.addItem),
      mergeMap(({ bankId, item }) =>
        this.api.addItem(bankId, item).pipe(
          map((added) => QuestionBanksActions.addItemSuccess({ item: added })),
          catchError((error) =>
            of(QuestionBanksActions.addItemFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
