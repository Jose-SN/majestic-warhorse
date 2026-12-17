import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DISCUSSIONS_FEATURE_KEY, DiscussionsState } from './discussions.state';

export const selectDiscussionsState =
  createFeatureSelector<DiscussionsState>(DISCUSSIONS_FEATURE_KEY);

export const selectDiscussions = createSelector(
  selectDiscussionsState,
  (state) => state.discussions
);
export const selectDiscussionsLoading = createSelector(
  selectDiscussionsState,
  (state) => state.loading
);
export const selectDiscussionsError = createSelector(
  selectDiscussionsState,
  (state) => state.error
);
