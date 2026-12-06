import { createFeatureSelector, createSelector } from '@ngrx/store';
import { LEARNING_HISTORY_FEATURE_KEY, LearningHistoryState } from './learning-history.state';

export const selectLearningHistoryState =
  createFeatureSelector<LearningHistoryState>(LEARNING_HISTORY_FEATURE_KEY);

export const selectLearningHistory = createSelector(
  selectLearningHistoryState,
  (state) => state.history
);

export const selectLearningHistoryLoading = createSelector(
  selectLearningHistoryState,
  (state) => state.loading
);

export const selectLearningHistoryError = createSelector(
  selectLearningHistoryState,
  (state) => state.error
);
