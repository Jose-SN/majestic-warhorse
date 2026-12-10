import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse,
} from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { CommonService } from '../shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '../shared/toaster/toaster-info';
import { LogoutService } from '../core/auth/logout.service';
import { AppContextService } from '../core/app-context.service';
import { SessionFacade } from '../store/session/session.facade';
@Injectable()
export class HeaderInterceptors implements HttpInterceptor {
  constructor(
    private commonService: CommonService,
    private logoutService: LogoutService,
    private appContext: AppContextService,
    private session: SessionFacade
  ) {}
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token: string | null = this.session.token;
    const appId: string | null = this.appContext.getAppIdSync();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (appId) {
      headers['x-app-id'] = appId;
    }
    const clonedRequest = Object.keys(headers).length > 0
      ? req.clone({ setHeaders: headers })
      : req;
    return next.handle(clonedRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        // Only a rejected session token ends the session — a 401 from a token-less
        // call (e.g. a wrong password on login) is left to the caller. Once logged
        // out the token is gone, so parallel 401s don't log out / toast twice.
        if (error.status === 401 && token && this.session.token) {
          this.logoutService.logOutApplication();
          this.commonService.openToaster({
            message: 'Your session has expired. Please log in again.',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        }
        return throwError(() => error);
      })
    );
  }
}
