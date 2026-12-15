import { createReducer, on } from '@ngrx/store';
import { ReportingActions } from './reporting.actions';
import { initialReportingState } from './reporting.state';

export const reportingReducer = createReducer(
  initialReportingState,

  // Clear the report so switching teacher never shows the previous one.
  on(ReportingActions.load, (state) => ({ ...state, report: null, loading: true, error: null })),
  on(ReportingActions.loadSuccess, (state, { report }) => ({
    ...state,
    report,
    loading: false,
    error: null,
  })),
  on(ReportingActions.loadFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(ReportingActions.loadAssessments, (state) => ({
    ...state,
    assessmentsLoading: true,
    assessmentsError: null,
  })),
  on(ReportingActions.loadAssessmentsSuccess, (state, { assessments }) => ({
    ...state,
    assessments,
    assessmentsLoading: false,
  })),
  on(ReportingActions.loadAssessmentsFailure, (state, { error }) => ({
    ...state,
    assessmentsLoading: false,
    assessmentsError: error,
  }))
);
