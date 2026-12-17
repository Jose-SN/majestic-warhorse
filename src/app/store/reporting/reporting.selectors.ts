import { createFeatureSelector, createSelector } from '@ngrx/store';
import { REPORTING_FEATURE_KEY, ReportingState } from './reporting.state';

export const selectReportingState = createFeatureSelector<ReportingState>(REPORTING_FEATURE_KEY);

export const selectReport = createSelector(selectReportingState, (state) => state.report);
export const selectReportLoading = createSelector(selectReportingState, (state) => state.loading);
export const selectReportError = createSelector(selectReportingState, (state) => state.error);

export const selectAssessmentReport = createSelector(selectReportingState, (state) => state.assessments);
export const selectAssessmentReportLoading = createSelector(
  selectReportingState,
  (state) => state.assessmentsLoading
);
export const selectAssessmentReportError = createSelector(
  selectReportingState,
  (state) => state.assessmentsError
);
