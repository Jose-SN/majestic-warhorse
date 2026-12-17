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
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { LogoutService } from '../core/auth/logout.service';
import { AppContextService } from '@shared-services/core/app-context.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { injectEnvironment } from '@shared-services';
@Injectable()
export class HeaderInterceptors implements HttpInterceptor {
  private readonly environment = injectEnvironment();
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
    // Learning context only matters to the Logic backend; other origins would
    // need CORS allowances for these headers.
    if (token && req.url.startsWith(this.environment.majesticWarhorseApi)) {
      const mode = this.session.contextMode();
      const orgId = this.session.organizationId();
      if (mode === 'personal') {
        headers['x-learning-context'] = 'personal';
      } else if (mode === 'organization' && orgId) {
        headers['x-organization-id'] = orgId;
      }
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
