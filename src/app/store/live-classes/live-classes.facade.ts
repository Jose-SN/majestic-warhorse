import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from 'src/app/store/shared/facade-runner';
import {
  ILiveClass,
  ILiveClassInput,
  LiveClassStatus,
} from 'src/app/services/api-service/live-classes-api.service';
import { LiveClassesActions } from './live-classes.actions';
import { selectLiveClassesBusy } from './live-classes.selectors';

/** Entry point for the live-class slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class LiveClassesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly busy$ = this.store.select(selectLiveClassesBusy);

  /** Upcoming/live classes for the current user (the calendar). */
  loadUpcoming(userId: string): Observable<ILiveClass[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadUpcoming({ userId }),
      LiveClassesActions.loadUpcomingSuccess.type,
      LiveClassesActions.loadUpcomingFailure.type,
      (action) => action['classes'] as ILiveClass[]
    );
  }

  /** All classes for a course (instructor view). */
  loadByCourse(courseId: string): Observable<ILiveClass[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadByCourse({ courseId }),
      LiveClassesActions.loadByCourseSuccess.type,
      LiveClassesActions.loadByCourseFailure.type,
      (action) => action['classes'] as ILiveClass[]
    );
  }

  /** Schedule a class. */
  schedule(input: ILiveClassInput): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.schedule({ input }),
      LiveClassesActions.scheduleSuccess.type,
      LiveClassesActions.scheduleFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Set lifecycle status (e.g. cancel). */
  setStatus(id: string, status: LiveClassStatus): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.setStatus({ id, status }),
      LiveClassesActions.setStatusSuccess.type,
      LiveClassesActions.setStatusFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Authorize + record a join; resolves with the class and its join URL. */
  join(id: string): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.join({ id }),
      LiveClassesActions.joinSuccess.type,
      LiveClassesActions.joinFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Record a leave. */
  leave(id: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.leave({ id }),
      LiveClassesActions.leaveSuccess.type,
      LiveClassesActions.leaveFailure.type,
      (action) => action['id'] as string
    );
  }
}
