import { Injectable, inject } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, filter, map, take } from 'rxjs';
import { HealthCheckActions } from './health-check.actions';

/**
 * Entry point for the health-check slice. Results are correlated by `url`
 * because the orchestrating `HealthCheckService` fires several pings at once
 * (a type-only match would cross-resolve concurrent checks).
 */
@Injectable({ providedIn: 'root' })
export class HealthCheckFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  reachable(url: string): Observable<boolean> {
    const result$ = this.actions$.pipe(
      ofType(HealthCheckActions.checkReachabilityResult),
      filter((action) => action.url === url),
      take(1),
      map((action) => action.reachable)
    );
    this.store.dispatch(HealthCheckActions.checkReachability({ url }));
    return result$;
  }
}
