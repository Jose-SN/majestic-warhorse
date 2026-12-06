import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { ReportingActions } from './reporting.actions';
import {
  selectReport,
  selectReportError,
  selectReportLoading,
} from './reporting.selectors';

/** Entry point for the reporting slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class ReportingFacade {
  private readonly store = inject(Store);

  readonly report$ = this.store.select(selectReport);
  readonly loading$ = this.store.select(selectReportLoading);
  readonly error$ = this.store.select(selectReportError);

  load(organizationId?: string, createdBy?: string): void {
    this.store.dispatch(ReportingActions.load({ organizationId, createdBy }));
  }
}
