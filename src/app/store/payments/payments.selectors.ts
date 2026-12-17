import { createFeatureSelector, createSelector } from '@ngrx/store';
import { PAYMENTS_FEATURE_KEY, PaymentsState } from './payments.state';

export const selectPaymentsState = createFeatureSelector<PaymentsState>(PAYMENTS_FEATURE_KEY);

export const selectPaymentsBusy = createSelector(selectPaymentsState, (state) => state.busy);
