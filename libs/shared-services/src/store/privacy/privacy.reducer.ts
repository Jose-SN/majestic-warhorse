import { createReducer, on } from '@ngrx/store';
import { PrivacyActions } from './privacy.actions';
import { initialPrivacyState } from './privacy.state';

export const privacyReducer = createReducer(
  initialPrivacyState,

  on(PrivacyActions.export, PrivacyActions.delete, (state) => ({
    ...state,
    busy: true,
    error: null,
  })),
  on(PrivacyActions.exportSuccess, PrivacyActions.deleteSuccess, (state) => ({
    ...state,
    busy: false,
  })),
  on(PrivacyActions.exportFailure, PrivacyActions.deleteFailure, (state, { error }) => ({
    ...state,
    busy: false,
    error,
  }))
);
