import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  IPaymentConfirmResult,
  IPaymentIntent,
} from '@web-app/services/api-service/payments-api.service';
import { PaymentsActions } from './payments.actions';
import { selectPaymentsBusy } from './payments.selectors';

/** Entry point for the demo payment slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class PaymentsFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly busy$ = this.store.select(selectPaymentsBusy);

  /** One-shot: create a demo payment intent for a paid course. */
  createIntent(
    userId: string,
    courseId: string,
    organizationId?: string
  ): Observable<IPaymentIntent> {
    return runAction(
      this.store,
      this.actions$,
      PaymentsActions.createIntent({ userId, courseId, organizationId }),
      PaymentsActions.createIntentSuccess.type,
      PaymentsActions.createIntentFailure.type,
      (action) => action['intent'] as IPaymentIntent
    );
  }

  /** One-shot: confirm a demo payment and grant access. */
  confirm(reference: string, userId: string, card: string): Observable<IPaymentConfirmResult> {
    return runAction(
      this.store,
      this.actions$,
      PaymentsActions.confirm({ reference, userId, card }),
      PaymentsActions.confirmSuccess.type,
      PaymentsActions.confirmFailure.type,
      (action) => action['result'] as IPaymentConfirmResult
    );
  }
}
