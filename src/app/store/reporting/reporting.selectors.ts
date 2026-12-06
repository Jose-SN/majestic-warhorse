import { createFeatureSelector, createSelector } from '@ngrx/store';
import { REPORTING_FEATURE_KEY, ReportingState } from './reporting.state';

export const selectReportingState = createFeatureSelector<ReportingState>(REPORTING_FEATURE_KEY);

export const selectReport = createSelector(selectReportingState, (state) => state.report);
export const selectReportLoading = createSelector(selectReportingState, (state) => state.loading);
export const selectReportError = createSelector(selectReportingState, (state) => state.error);
