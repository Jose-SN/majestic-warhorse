import { createReducer, on } from '@ngrx/store';
import { ReportingActions } from './reporting.actions';
import { initialReportingState } from './reporting.state';

export const reportingReducer = createReducer(
  initialReportingState,

  on(ReportingActions.load, (state) => ({ ...state, loading: true, error: null })),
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
  }))
);
