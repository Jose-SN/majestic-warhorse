import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of } from 'rxjs';
import { MailApiService } from 'src/app/services/api-service/mail-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
import { MailActions } from './mail.actions';

@Injectable()
export class MailEffects {
  private readonly actions$ = inject(Actions);
  private readonly mailApi = inject(MailApiService);

  sendGmail$ = createEffect(() =>
    this.actions$.pipe(
      ofType(MailActions.sendGmail),
      mergeMap(({ payload }) =>
        this.mailApi.sendGmail(payload).pipe(
          map((response) => MailActions.sendGmailSuccess({ response })),
          catchError((error) => of(MailActions.sendGmailFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );
}
