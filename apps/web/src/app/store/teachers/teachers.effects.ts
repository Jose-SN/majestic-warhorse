import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of } from 'rxjs';
import { TeachersApiService } from '@web-app/services/api-service/teachers-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { rosterKey } from '@web-app/store/shared/roster.util';
import { TeachersActions } from './teachers.actions';

@Injectable()
export class TeachersEffects {
  private readonly actions$ = inject(Actions);
  private readonly teachersApi = inject(TeachersApiService);

  loadTeachers$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeachersActions.loadTeachers),
      mergeMap(({ params }) =>
        this.teachersApi.getTeachers(params).pipe(
          map((response) =>
            TeachersActions.loadTeachersSuccess({
              key: rosterKey(params.organization_id, params.status),
              response,
            })
          ),
          catchError((error) =>
            of(TeachersActions.loadTeachersFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveTeacher$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeachersActions.saveTeacher),
      exhaustMap(({ payload }) =>
        this.teachersApi.saveTeacher(payload).pipe(
          map((response) => TeachersActions.saveTeacherSuccess({ response })),
          catchError((error) =>
            of(TeachersActions.saveTeacherFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  approveTeacher$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeachersActions.approveTeacher),
      exhaustMap(({ rosterRowId, status }) =>
        this.teachersApi.approveTeacher(rosterRowId, status).pipe(
          map((response) => TeachersActions.approveTeacherSuccess({ response })),
          catchError((error) =>
            of(TeachersActions.approveTeacherFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  approveTeachersBulk$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeachersActions.approveTeachersBulk),
      exhaustMap(({ ids, status }) =>
        this.teachersApi.approveTeachersBulk(ids, status).pipe(
          map((response) => TeachersActions.approveTeachersBulkSuccess({ response })),
          catchError((error) =>
            of(TeachersActions.approveTeachersBulkFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
