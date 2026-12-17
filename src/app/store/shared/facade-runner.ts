import { Actions, ofType } from '@ngrx/effects';
import { Action, Store } from '@ngrx/store';
import { Observable, mergeMap, of, take, throwError } from 'rxjs';

/**
 * Dispatches `request`, then listens on the global action stream for the first
 * matching success/failure action and projects it into a value (or throws on
 * failure). Lets facades expose the same Observable call shape the feature's
 * `*-api.service` used to, while keeping the component → facade → store → effect
 * → api flow. Mirrors the private `run` helper in `IamFacade`.
 */
export function runAction<T>(
  store: Store,
  actions$: Actions,
  request: Action,
  successType: string,
  failureType: string,
  project: (action: Record<string, unknown>) => T
): Observable<T> {
  const result$ = actions$.pipe(
    ofType(successType, failureType),
    take(1),
    mergeMap((action) => {
      if (action.type === failureType) {
        const message = (action as { error?: string }).error ?? 'Request failed';
        return throwError(() => ({
          message,
          errors: [{ msg: message }],
        }));
      }
      return of(project(action as unknown as Record<string, unknown>));
    })
  );
  store.dispatch(request);
  return result$;
}
