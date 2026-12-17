import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { UserRoleApiService } from '@web-app/services/api-service/user-role-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { UserRoleActions } from './user-role.actions';

@Injectable()
export class UserRoleEffects {
  private readonly actions$ = inject(Actions);
  private readonly userRoleApi = inject(UserRoleApiService);

  loadOverview$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.loadOverview),
      switchMap(({ organizationId, userId }) =>
        this.userRoleApi.getOverview(organizationId, userId).pipe(
          map((overview) => UserRoleActions.loadOverviewSuccess({ overview })),
          catchError((error) =>
            of(UserRoleActions.loadOverviewFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadMyContext$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.loadMyContext),
      switchMap(() =>
        this.userRoleApi.getMyContext().pipe(
          map((context) => UserRoleActions.loadMyContextSuccess({ context })),
          catchError((error) =>
            of(UserRoleActions.loadMyContextFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  becomeTeacher$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.becomeTeacher),
      exhaustMap(() =>
        this.userRoleApi.becomeTeacher().pipe(
          map(({ created }) => UserRoleActions.becomeTeacherSuccess({ created })),
          catchError((error) =>
            of(UserRoleActions.becomeTeacherFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadCapabilityMatrix$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.loadCapabilityMatrix),
      switchMap(() =>
        this.userRoleApi.getCapabilityMatrix().pipe(
          map((matrix) => UserRoleActions.loadCapabilityMatrixSuccess({ matrix })),
          catchError((error) =>
            of(UserRoleActions.loadCapabilityMatrixFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadPermissions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.loadPermissions),
      switchMap(({ organizationId, userId }) =>
        this.userRoleApi.getPermissions(organizationId, userId).pipe(
          map((permissions) => UserRoleActions.loadPermissionsSuccess({ permissions })),
          catchError((error) =>
            of(UserRoleActions.loadPermissionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveRole$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserRoleActions.saveRole),
      exhaustMap(({ payload }) =>
        this.userRoleApi.saveRole(payload).pipe(
          map((response) => UserRoleActions.saveRoleSuccess({ response })),
          catchError((error) =>
            of(UserRoleActions.saveRoleFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
