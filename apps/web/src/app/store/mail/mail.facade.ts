import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { SendGmailPayload } from '@web-app/services/api-service/mail-api.service';
import { runAction } from '@web-app/store/shared/facade-runner';
import { MailActions } from './mail.actions';

/** Entry point for the mail slice. Mirrors the former `MailApiService`. */
@Injectable({ providedIn: 'root' })
export class MailFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  sendGmail(payload: SendGmailPayload): Observable<unknown> {
    return runAction(
      this.store,
      this.actions$,
      MailActions.sendGmail({ payload }),
      MailActions.sendGmailSuccess.type,
      MailActions.sendGmailFailure.type,
      (action) => action['response']
    );
  }
}
