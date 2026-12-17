import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { ReportingActions } from './reporting.actions';
import {
  selectAssessmentReport,
  selectAssessmentReportError,
  selectAssessmentReportLoading,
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

  readonly assessments$ = this.store.select(selectAssessmentReport);
  readonly assessmentsLoading$ = this.store.select(selectAssessmentReportLoading);
  readonly assessmentsError$ = this.store.select(selectAssessmentReportError);

  /** The course report for the signed-in role; an org admin may name one teacher. */
  load(teacherId?: string): void {
    this.store.dispatch(ReportingActions.load({ teacherId }));
  }

  /** Every assessment in scope (scope comes from the signed-in role on the server). */
  loadAssessments(): void {
    this.store.dispatch(ReportingActions.loadAssessments());
  }
}
