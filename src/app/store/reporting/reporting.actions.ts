import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { ICourseReport, IReportAssessmentRow } from 'src/app/services/api-service/reporting-api.service';

export const ReportingActions = createActionGroup({
  source: 'Reporting',
  events: {
    'Load': props<{ organizationId?: string; createdBy?: string }>(),
    'Load Success': props<{ report: ICourseReport }>(),
    'Load Failure': props<{ error: string }>(),

    'Load Assessments': emptyProps(),
    'Load Assessments Success': props<{ assessments: IReportAssessmentRow[] }>(),
    'Load Assessments Failure': props<{ error: string }>(),
  },
});
