import { ICourseReport, IReportAssessmentRow } from '@web-app/services/api-service/reporting-api.service';

export const REPORTING_FEATURE_KEY = 'reporting';

export interface ReportingState {
  report: ICourseReport | null;
  loading: boolean;
  error: string | null;
  assessments: IReportAssessmentRow[] | null;
  assessmentsLoading: boolean;
  assessmentsError: string | null;
}

export const initialReportingState: ReportingState = {
  report: null,
  loading: false,
  error: null,
  assessments: null,
  assessmentsLoading: false,
  assessmentsError: null,
};
