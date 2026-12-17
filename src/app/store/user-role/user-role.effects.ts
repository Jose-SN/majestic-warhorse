import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { UserRoleApiService } from 'src/app/services/api-service/user-role-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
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
