import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { LearningHistoryApiService } from '@web-app/services/api-service/learning-history-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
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
          map((history) => LearningHistoryActions.loadSuccess({ userId, history })),
          catchError((error) =>
            of(LearningHistoryActions.loadFailure({ userId, error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadRoster$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LearningHistoryActions.loadRoster),
      switchMap(({ teacherId }) =>
        this.api.getTeacherRoster(teacherId).pipe(
          map((roster) => LearningHistoryActions.loadRosterSuccess({ roster })),
          catchError((error) =>
            of(LearningHistoryActions.loadRosterFailure({ teacherId, error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadOrgOverview$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LearningHistoryActions.loadOrgOverview),
      switchMap(() =>
        this.api.getOrgOverview().pipe(
          map((overview) => LearningHistoryActions.loadOrgOverviewSuccess({ overview })),
          catchError((error) =>
            of(LearningHistoryActions.loadOrgOverviewFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
