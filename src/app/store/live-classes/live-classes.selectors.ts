import { createFeatureSelector, createSelector } from '@ngrx/store';
import { LIVE_CLASSES_FEATURE_KEY, LiveClassesState } from './live-classes.state';

export const selectLiveClassesState =
  createFeatureSelector<LiveClassesState>(LIVE_CLASSES_FEATURE_KEY);

export const selectLiveClassesBusy = createSelector(
  selectLiveClassesState,
  (state) => state.busy
);

export const selectUpcomingLiveClasses = createSelector(
  selectLiveClassesState,
  (state) => state.upcoming
);
