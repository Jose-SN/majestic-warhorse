import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ASSESSMENTS_FEATURE_KEY, AssessmentsState } from './assessments.state';

export const selectAssessmentsState =
  createFeatureSelector<AssessmentsState>(ASSESSMENTS_FEATURE_KEY);

export const selectAssessments = createSelector(
  selectAssessmentsState,
  (state) => state.assessments
);

export const selectAssessmentAttempts = createSelector(
  selectAssessmentsState,
  (state) => state.attempts
);

export const selectAssessmentsLoading = createSelector(
  selectAssessmentsState,
  (state) => state.loading
);

export const selectAssessmentsSaving = createSelector(
  selectAssessmentsState,
  (state) => state.saving
);

export const selectAssessmentsError = createSelector(
  selectAssessmentsState,
  (state) => state.error
);
