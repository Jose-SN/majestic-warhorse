import { createReducer, on } from '@ngrx/store';
import { SessionActions } from './session.actions';
import { initialSessionState } from './session.state';

export const sessionReducer = createReducer(
  initialSessionState,
  on(SessionActions.hydrate, (state, { values }) => ({ ...state, ...values })),
  on(SessionActions.patch, (state, { values }) => ({ ...state, ...values })),
  on(SessionActions.clear, () => ({ ...initialSessionState }))
);
