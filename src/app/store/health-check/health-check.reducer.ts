import { createReducer, on } from '@ngrx/store';
import { HealthCheckActions } from './health-check.actions';
import { initialHealthCheckState } from './health-check.state';

export const healthCheckReducer = createReducer(
  initialHealthCheckState,

  on(HealthCheckActions.checkReachability, (state) => ({ ...state, checking: true })),
  on(HealthCheckActions.checkReachabilityResult, (state) => ({ ...state, checking: false }))
);
