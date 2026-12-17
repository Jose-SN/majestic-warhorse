import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  IErasureResult,
  IPersonalDataExport,
} from '@web-app/services/api-service/privacy-api.service';
import { PrivacyActions } from './privacy.actions';
import { selectPrivacyBusy } from './privacy.selectors';

/** Entry point for the privacy (GDPR) slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class PrivacyFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly busy$ = this.store.select(selectPrivacyBusy);

  /** One-shot: the user's full data export. */
  exportData(userId: string): Observable<IPersonalDataExport> {
    return runAction(
      this.store,
      this.actions$,
      PrivacyActions.export({ userId }),
      PrivacyActions.exportSuccess.type,
      PrivacyActions.exportFailure.type,
      (action) => action['export'] as IPersonalDataExport
    );
  }

  /** One-shot: erase the user's data. Irreversible. */
  deleteData(userId: string): Observable<IErasureResult> {
    return runAction(
      this.store,
      this.actions$,
      PrivacyActions.delete({ userId }),
      PrivacyActions.deleteSuccess.type,
      PrivacyActions.deleteFailure.type,
      (action) => action['result'] as IErasureResult
    );
  }
}
