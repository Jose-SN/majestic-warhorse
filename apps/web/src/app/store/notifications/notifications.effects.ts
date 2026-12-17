import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap, of, switchMap } from 'rxjs';
import { NotificationsApiService } from '@web-app/services/api-service/notifications-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { NotificationsActions } from './notifications.actions';

@Injectable()
export class NotificationsEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(NotificationsApiService);

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotificationsActions.load),
      switchMap(({ userId }) =>
        this.api.list(userId).pipe(
          map((notifications) => NotificationsActions.loadSuccess({ notifications })),
          catchError((error) =>
            of(NotificationsActions.loadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadUnreadCount$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotificationsActions.loadUnreadCount),
      switchMap(({ userId }) =>
        this.api.unreadCount(userId).pipe(
          map((count) => NotificationsActions.loadUnreadCountSuccess({ count })),
          catchError((error) =>
            of(NotificationsActions.loadUnreadCountFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  markRead$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotificationsActions.markRead),
      mergeMap(({ id, userId }) =>
        this.api.markRead(id, userId).pipe(
          map((notification) => NotificationsActions.markReadSuccess({ notification })),
          catchError((error) =>
            of(NotificationsActions.markReadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  markAllRead$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotificationsActions.markAllRead),
      mergeMap(({ userId }) =>
        this.api.markAllRead(userId).pipe(
          map(() => NotificationsActions.markAllReadSuccess()),
          catchError((error) =>
            of(NotificationsActions.markAllReadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
