import { createActionGroup, props } from '@ngrx/store';
import { AuditLogRow } from '@web-app/services/api-service/audit-api.service';

export const AuditActions = createActionGroup({
  source: 'Audit',
  events: {
    'Load Logs': props<{ organizationId: string; limit: number }>(),
    'Load Logs Success': props<{ rows: AuditLogRow[] }>(),
    'Load Logs Failure': props<{ error: string }>(),
  },
});
