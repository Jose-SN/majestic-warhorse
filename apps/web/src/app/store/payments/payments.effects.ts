import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { PaymentsApiService } from '@web-app/services/api-service/payments-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { PaymentsActions } from './payments.actions';

@Injectable()
export class PaymentsEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(PaymentsApiService);

  createIntent$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PaymentsActions.createIntent),
      exhaustMap(({ userId, courseId, organizationId }) =>
        this.api.createIntent(userId, courseId, organizationId).pipe(
          map((intent) => PaymentsActions.createIntentSuccess({ intent })),
          catchError((error) =>
            of(PaymentsActions.createIntentFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  confirm$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PaymentsActions.confirm),
      exhaustMap(({ reference, userId, card }) =>
        this.api.confirm(reference, userId, card).pipe(
          map((result) => PaymentsActions.confirmSuccess({ result })),
          catchError((error) =>
            of(PaymentsActions.confirmFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
