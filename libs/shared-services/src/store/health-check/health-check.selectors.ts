import { createFeatureSelector, createSelector } from '@ngrx/store';
import { HEALTH_CHECK_FEATURE_KEY, HealthCheckState } from './health-check.state';

export const selectHealthCheckState =
  createFeatureSelector<HealthCheckState>(HEALTH_CHECK_FEATURE_KEY);

export const selectHealthChecking = createSelector(
  selectHealthCheckState,
  (state) => state.checking
);
