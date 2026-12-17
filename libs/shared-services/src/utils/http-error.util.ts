import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

/**
 * `catchError` handler for API calls. Rethrows the backend's response body
 * (`{ message, statusCode, ... }`) so callers see the server's error, not the
 * `HttpErrorResponse` wrapper. A plain function, so it can be passed unbound.
 */
export function handleHttpError(error: HttpErrorResponse): Observable<never> {
  return throwError(() => error.error);
}
