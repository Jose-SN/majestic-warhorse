import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { PrivacyApiService } from '@web-app/services/api-service/privacy-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { PrivacyActions } from './privacy.actions';

@Injectable()
export class PrivacyEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(PrivacyApiService);

  export$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrivacyActions.export),
      exhaustMap(({ userId }) =>
        this.api.exportData(userId).pipe(
          map((data) => PrivacyActions.exportSuccess({ export: data })),
          catchError((error) =>
            of(PrivacyActions.exportFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  delete$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrivacyActions.delete),
      exhaustMap(({ userId }) =>
        this.api.deleteData(userId).pipe(
          map((result) => PrivacyActions.deleteSuccess({ result })),
          catchError((error) =>
            of(PrivacyActions.deleteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
