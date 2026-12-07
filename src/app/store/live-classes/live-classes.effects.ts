import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of } from 'rxjs';
import { LiveClassesApiService } from 'src/app/services/api-service/live-classes-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
import { LiveClassesActions } from './live-classes.actions';

@Injectable()
export class LiveClassesEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(LiveClassesApiService);

  loadUpcoming$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadUpcoming),
      exhaustMap(({ userId }) =>
        this.api.getUpcoming(userId).pipe(
          map((classes) => LiveClassesActions.loadUpcomingSuccess({ classes })),
          catchError((error) =>
            of(LiveClassesActions.loadUpcomingFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadByCourse),
      exhaustMap(({ courseId }) =>
        this.api.getByCourse(courseId).pipe(
          map((classes) => LiveClassesActions.loadByCourseSuccess({ classes })),
          catchError((error) =>
            of(LiveClassesActions.loadByCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  schedule$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.schedule),
      exhaustMap(({ input }) =>
        this.api.schedule(input).pipe(
          map((liveClass) => LiveClassesActions.scheduleSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.scheduleFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  setStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.setStatus),
      mergeMap(({ id, status }) =>
        this.api.setStatus(id, status).pipe(
          map((liveClass) => LiveClassesActions.setStatusSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.setStatusFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  join$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.join),
      exhaustMap(({ id }) =>
        this.api.join(id).pipe(
          map((liveClass) => LiveClassesActions.joinSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.joinFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  leave$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.leave),
      mergeMap(({ id }) =>
        this.api.leave(id).pipe(
          map(() => LiveClassesActions.leaveSuccess({ id })),
          catchError((error) =>
            of(LiveClassesActions.leaveFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
