import { createActionGroup, props } from '@ngrx/store';
import {
  IErasureResult,
  IPersonalDataExport,
} from '@web-app/services/api-service/privacy-api.service';

export const PrivacyActions = createActionGroup({
  source: 'Privacy',
  events: {
    'Export': props<{ userId: string }>(),
    'Export Success': props<{ export: IPersonalDataExport }>(),
    'Export Failure': props<{ error: string }>(),

    'Delete': props<{ userId: string }>(),
    'Delete Success': props<{ result: IErasureResult }>(),
    'Delete Failure': props<{ error: string }>(),
  },
});
