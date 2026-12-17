import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { LearningHistoryActions } from './learning-history.actions';
import {
  selectLearningHistory,
  selectLearningHistoryError,
  selectLearningHistoryLoading,
  selectOrgOverview,
  selectOrgOverviewError,
  selectOrgOverviewLoading,
  selectTeacherRoster,
  selectTeacherRosterError,
  selectTeacherRosterLoading,
} from './learning-history.selectors';

/** Entry point for the learning-history slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class LearningHistoryFacade {
  private readonly store = inject(Store);

  readonly history$ = this.store.select(selectLearningHistory);
  readonly loading$ = this.store.select(selectLearningHistoryLoading);
  readonly error$ = this.store.select(selectLearningHistoryError);

  readonly roster$ = this.store.select(selectTeacherRoster);
  readonly rosterLoading$ = this.store.select(selectTeacherRosterLoading);
  readonly rosterError$ = this.store.select(selectTeacherRosterError);

  readonly orgOverview$ = this.store.select(selectOrgOverview);
  readonly orgOverviewLoading$ = this.store.select(selectOrgOverviewLoading);
  readonly orgOverviewError$ = this.store.select(selectOrgOverviewError);

  /** An organisation's teachers and students with progress (org admins only). */
  loadOrgOverview(): void {
    this.store.dispatch(LearningHistoryActions.loadOrgOverview());
  }

  /** A learner's history; the server limits a teacher to their own courses. */
  load(userId: string): void {
    this.store.dispatch(LearningHistoryActions.load({ userId }));
  }

  /** A teacher's students with progress on that teacher's courses. */
  loadRoster(teacherId: string): void {
    this.store.dispatch(LearningHistoryActions.loadRoster({ teacherId }));
  }
}
