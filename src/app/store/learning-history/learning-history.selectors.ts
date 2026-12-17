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

export const selectTeacherRoster = createSelector(selectLearningHistoryState, (state) => state.roster);

export const selectTeacherRosterLoading = createSelector(
  selectLearningHistoryState,
  (state) => state.rosterLoading
);

export const selectTeacherRosterError = createSelector(
  selectLearningHistoryState,
  (state) => state.rosterError
);

export const selectOrgOverview = createSelector(selectLearningHistoryState, (state) => state.orgOverview);

export const selectOrgOverviewLoading = createSelector(
  selectLearningHistoryState,
  (state) => state.orgOverviewLoading
);

export const selectOrgOverviewError = createSelector(
  selectLearningHistoryState,
  (state) => state.orgOverviewError
);
