import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { LearningHistoryApiService } from 'src/app/services/api-service/learning-history-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
import { LearningHistoryActions } from './learning-history.actions';

@Injectable()
export class LearningHistoryEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(LearningHistoryApiService);

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LearningHistoryActions.load),
      switchMap(({ userId }) =>
        this.api.getForUser(userId).pipe(
          map((history) => LearningHistoryActions.loadSuccess({ history })),
          catchError((error) =>
            of(LearningHistoryActions.loadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
