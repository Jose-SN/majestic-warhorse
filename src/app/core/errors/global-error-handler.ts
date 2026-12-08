import { ErrorHandler, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

/**
 * Last-resort handler for uncaught client errors. Logs one structured entry
 * (error name, message, route path) — never request bodies, tokens or query
 * strings. HTTP failures are surfaced by their callers and the interceptor, so
 * they are not logged twice here.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    const err = (error as { rejection?: unknown })?.rejection ?? error;
    if (err instanceof HttpErrorResponse) {
      return;
    }
    const { name, message } = err instanceof Error ? err : { name: 'Error', message: String(err) };
    console.error({
      event: 'client_error',
      name,
      message,
      path: window.location.pathname,
      at: new Date().toISOString(),
    }, err);
  }
}
