import { createReducer, on } from '@ngrx/store';
import { PaymentsActions } from './payments.actions';
import { initialPaymentsState } from './payments.state';

export const paymentsReducer = createReducer(
  initialPaymentsState,

  on(PaymentsActions.createIntent, PaymentsActions.confirm, (state) => ({
    ...state,
    busy: true,
    error: null,
  })),
  on(PaymentsActions.createIntentSuccess, PaymentsActions.confirmSuccess, (state) => ({
    ...state,
    busy: false,
  })),
  on(
    PaymentsActions.createIntentFailure,
    PaymentsActions.confirmFailure,
    (state, { error }) => ({
      ...state,
      busy: false,
      error,
    })
  )
);
