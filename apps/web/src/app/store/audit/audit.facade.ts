import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { AuditLogRow } from '@web-app/services/api-service/audit-api.service';
import { runAction } from '@web-app/store/shared/facade-runner';
import { AuditActions } from './audit.actions';

/** Entry point for the audit slice. Logs are read on demand and not kept in state. */
@Injectable({ providedIn: 'root' })
export class AuditFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  /** One-shot: the latest audit entries for an organization. */
  logs(organizationId: string, limit = 50): Observable<AuditLogRow[]> {
    return runAction(
      this.store,
      this.actions$,
      AuditActions.loadLogs({ organizationId, limit }),
      AuditActions.loadLogsSuccess.type,
      AuditActions.loadLogsFailure.type,
      (action) => (action['rows'] as AuditLogRow[]) ?? []
    );
  }
}
