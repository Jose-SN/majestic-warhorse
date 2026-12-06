export const PAYMENTS_FEATURE_KEY = 'payments';

export interface PaymentsState {
  busy: boolean;
  error: string | null;
}

export const initialPaymentsState: PaymentsState = {
  busy: false,
  error: null,
};
