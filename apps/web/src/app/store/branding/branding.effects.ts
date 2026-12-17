import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, defer, exhaustMap, map, of, switchMap } from 'rxjs';
import { BrandingApiService } from '@web-app/services/api-service/branding-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { BrandingActions } from './branding.actions';

@Injectable()
export class BrandingEffects {
  private readonly actions$ = inject(Actions);
  private readonly brandingApi = inject(BrandingApiService);

  loadBranding$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BrandingActions.loadBranding),
      switchMap(({ organizationId }) =>
        // defer so the service's synchronous validation throw is caught here.
        defer(() => this.brandingApi.getBranding(organizationId)).pipe(
          map((branding) => BrandingActions.loadBrandingSuccess({ branding })),
          catchError((error) =>
            of(BrandingActions.loadBrandingFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveBranding$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BrandingActions.saveBranding),
      exhaustMap(({ payload }) =>
        defer(() => this.brandingApi.saveBranding(payload)).pipe(
          map((branding) => BrandingActions.saveBrandingSuccess({ branding })),
          catchError((error) =>
            of(BrandingActions.saveBrandingFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteBranding$ = createEffect(() =>
    this.actions$.pipe(
      ofType(BrandingActions.deleteBranding),
      exhaustMap(({ organizationId }) =>
        defer(() => this.brandingApi.deleteBranding(organizationId)).pipe(
          map((result) => BrandingActions.deleteBrandingSuccess({ result })),
          catchError((error) =>
            of(BrandingActions.deleteBrandingFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
