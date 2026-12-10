import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { LearningHistoryActions } from './learning-history.actions';
import {
  selectLearningHistory,
  selectLearningHistoryError,
  selectLearningHistoryLoading,
} from './learning-history.selectors';

/** Entry point for the learning-history slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class LearningHistoryFacade {
  private readonly store = inject(Store);

  readonly history$ = this.store.select(selectLearningHistory);
  readonly loading$ = this.store.select(selectLearningHistoryLoading);
  readonly error$ = this.store.select(selectLearningHistoryError);

  load(userId: string): void {
    this.store.dispatch(LearningHistoryActions.load({ userId }));
  }
}
