import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { handleHttpError } from './http-error.util';

describe('handleHttpError', () => {
  it('rethrows the response body, not the HttpErrorResponse wrapper', async () => {
    const body = { message: 'Course not found', statusCode: 404 };
    const response = new HttpErrorResponse({ error: body, status: 404 });

    const result = firstValueFrom(throwError(() => response).pipe(catchError(handleHttpError)));

    await expect(result).rejects.toBe(body);
  });

  it('works unbound, the way it is passed to catchError', async () => {
    const handler = handleHttpError;
    const response = new HttpErrorResponse({ error: 'boom', status: 500 });

    await expect(firstValueFrom(handler(response))).rejects.toBe('boom');
  });

  it('leaves successful streams alone', async () => {
    await expect(firstValueFrom(of(1).pipe(catchError(handleHttpError)))).resolves.toBe(1);
  });
});
