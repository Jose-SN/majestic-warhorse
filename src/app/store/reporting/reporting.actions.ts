import { createActionGroup, props } from '@ngrx/store';
import { ICourseReport } from 'src/app/services/api-service/reporting-api.service';

export const ReportingActions = createActionGroup({
  source: 'Reporting',
  events: {
    'Load': props<{ organizationId?: string; createdBy?: string }>(),
    'Load Success': props<{ report: ICourseReport }>(),
    'Load Failure': props<{ error: string }>(),
  },
});
