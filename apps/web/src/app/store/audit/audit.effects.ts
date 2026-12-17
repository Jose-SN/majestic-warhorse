import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { AuditApiService } from '@web-app/services/api-service/audit-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { AuditActions } from './audit.actions';

@Injectable()
export class AuditEffects {
  private readonly actions$ = inject(Actions);
  private readonly auditApi = inject(AuditApiService);

  loadLogs$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuditActions.loadLogs),
      switchMap(({ organizationId, limit }) =>
        this.auditApi.list(organizationId, limit).pipe(
          map((rows) => AuditActions.loadLogsSuccess({ rows })),
          catchError((error) => of(AuditActions.loadLogsFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );
}
