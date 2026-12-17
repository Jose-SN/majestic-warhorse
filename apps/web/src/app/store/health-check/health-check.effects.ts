import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { map, mergeMap } from 'rxjs';
import { HealthCheckApiService } from '@web-app/services/api-service/health-check-api.service';
import { HealthCheckActions } from './health-check.actions';

@Injectable()
export class HealthCheckEffects {
  private readonly actions$ = inject(Actions);
  private readonly healthCheckApi = inject(HealthCheckApiService);

  checkReachability$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HealthCheckActions.checkReachability),
      mergeMap(({ url }) =>
        this.healthCheckApi
          .reachable(url)
          .pipe(map((reachable) => HealthCheckActions.checkReachabilityResult({ url, reachable })))
      )
    )
  );
}
