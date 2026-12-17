import { ICourseReport } from '@web-app/services/api-service/reporting-api.service';
import { ReportingActions } from './reporting.actions';
import { reportingReducer } from './reporting.reducer';
import { initialReportingState } from './reporting.state';

const report = (): ICourseReport => ({
  summary: {
    totalCourses: 1,
    publishedCourses: 1,
    totalEnrolments: 2,
    totalCertificates: 0,
    totalGradedAttempts: 0,
    averageScorePercent: 0,
    passRatePercent: 0,
  },
  courses: [],
});

describe('reportingReducer', () => {
  it('stores a loaded report', () => {
    const state = reportingReducer(
      initialReportingState,
      ReportingActions.loadSuccess({ report: report() })
    );
    expect(state.report?.summary.totalCourses).toBe(1);
    expect(state.loading).toBe(false);
  });

  it('clears the previous report while the next one loads, so a switched teacher never shows stale numbers', () => {
    const loaded = reportingReducer(
      initialReportingState,
      ReportingActions.loadSuccess({ report: report() })
    );
    const loading = reportingReducer(loaded, ReportingActions.load({ teacherId: 't2' }));
    expect(loading.report).toBeNull();
    expect(loading.loading).toBe(true);
  });

  it('keeps the error when loading fails', () => {
    const state = reportingReducer(
      initialReportingState,
      ReportingActions.loadFailure({ error: 'Forbidden' })
    );
    expect(state.error).toBe('Forbidden');
    expect(state.loading).toBe(false);
  });
});
