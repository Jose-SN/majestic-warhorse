import { createActionGroup, props } from '@ngrx/store';
import {
  IPaymentConfirmResult,
  IPaymentIntent,
} from '@web-app/services/api-service/payments-api.service';

export const PaymentsActions = createActionGroup({
  source: 'Payments',
  events: {
    'Create Intent': props<{
      userId: string;
      courseId: string;
      organizationId?: string;
    }>(),
    'Create Intent Success': props<{ intent: IPaymentIntent }>(),
    'Create Intent Failure': props<{ error: string }>(),

    'Confirm': props<{ reference: string; userId: string; card: string }>(),
    'Confirm Success': props<{ result: IPaymentConfirmResult }>(),
    'Confirm Failure': props<{ error: string }>(),
  },
});
