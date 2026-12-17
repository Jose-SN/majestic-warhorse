import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of, switchMap } from 'rxjs';
import { TeacherLinksApiService } from '@web-app/services/api-service/teacher-links-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { TeacherLinksActions } from './teacher-links.actions';

@Injectable()
export class TeacherLinksEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(TeacherLinksApiService);

  loadConnections$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.loadConnections),
      switchMap(() =>
        this.api.getConnections().pipe(
          map((connections) => TeacherLinksActions.loadConnectionsSuccess({ connections })),
          catchError((error) =>
            of(TeacherLinksActions.loadConnectionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  discoverTeachers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.discoverTeachers),
      // switchMap: a newer search replaces the one still in flight.
      switchMap(({ query }) =>
        this.api.discoverTeachers(query).pipe(
          map((teachers) => TeacherLinksActions.discoverTeachersSuccess({ teachers })),
          catchError((error) =>
            of(TeacherLinksActions.discoverTeachersFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  requestLink$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.requestLink),
      exhaustMap(({ target }) =>
        this.api.requestLink(target).pipe(
          map(({ created }) => TeacherLinksActions.requestLinkSuccess({ created })),
          catchError((error) =>
            of(TeacherLinksActions.requestLinkFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  /** A new request changes who I am waiting on, so re-read the list. */
  reloadAfterRequest$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.requestLinkSuccess),
      map(() => TeacherLinksActions.loadConnections())
    )
  );

  decideRequest$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.decideRequest),
      mergeMap(({ linkId, decision }) => {
        const call$ = decision === 'approve' ? this.api.approve(linkId) : this.api.reject(linkId);
        return call$.pipe(
          map(() => TeacherLinksActions.decideRequestSuccess({ linkId, decision })),
          catchError((error) =>
            of(TeacherLinksActions.decideRequestFailure({ error: getErrorMessage(error) }))
          )
        );
      })
    )
  );

  removeLink$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.removeLink),
      mergeMap(({ linkId }) =>
        this.api.removeLink(linkId).pipe(
          map(() => TeacherLinksActions.removeLinkSuccess({ linkId })),
          catchError((error) =>
            of(TeacherLinksActions.removeLinkFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadJoinCode$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.loadJoinCode),
      switchMap(() =>
        this.api.getJoinCode().pipe(
          map((code) => TeacherLinksActions.joinCodeSuccess({ code })),
          catchError((error) =>
            of(TeacherLinksActions.joinCodeFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  rotateJoinCode$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.rotateJoinCode),
      exhaustMap(() =>
        this.api.rotateJoinCode().pipe(
          map((code) => TeacherLinksActions.joinCodeSuccess({ code })),
          catchError((error) =>
            of(TeacherLinksActions.joinCodeFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  resolveJoinCode$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherLinksActions.resolveJoinCode),
      switchMap(({ code }) =>
        this.api.resolveJoinCode(code).pipe(
          map((owner) => TeacherLinksActions.resolveJoinCodeSuccess({ owner })),
          catchError((error) =>
            of(TeacherLinksActions.resolveJoinCodeFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
