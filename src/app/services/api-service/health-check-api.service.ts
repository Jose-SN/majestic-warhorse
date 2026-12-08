import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, timeout } from 'rxjs';
import { SKIP_SPINNER_HEADER } from './health-check.service';

@Injectable({ providedIn: 'root' })
export class HealthCheckApiService {
  private readonly pingTimeoutMs = 8000;
  private readonly skipSpinnerHeaders = new HttpHeaders().set(SKIP_SPINNER_HEADER, '1');

  constructor(private http: HttpClient) {}

  /**
   * True when the host returns any HTTP status (incl. 4xx/5xx).
   * False on timeout, network failure, or CORS status 0.
   */
  reachable(url: string): Observable<boolean> {
    return this.http
      .get(url, {
        observe: 'response',
        responseType: 'text',
        headers: this.skipSpinnerHeaders,
      })
      .pipe(
        timeout(this.pingTimeoutMs),
        map(() => true),
        catchError((err: unknown) => {
          if (
            err &&
            typeof err === 'object' &&
            'name' in err &&
            (err as { name: string }).name === 'TimeoutError'
          ) {
            return of(false);
          }
          const httpErr = err as HttpErrorResponse;
          return of(!!httpErr?.status && httpErr.status > 0);
        })
      );
  }
}
