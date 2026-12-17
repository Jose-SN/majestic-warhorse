import { HttpClient, HttpParams } from '@angular/common/http';
import { SessionFacade } from '../store/session/session.facade';
import { Injectable } from '@angular/core';
import { catchError, from, map, Observable, switchMap, throwError } from 'rxjs';
import { AppContextService } from '../core/app-context.service';
import { UserModel, handleHttpError, UserContextService } from '@shared-services';
import type { Organization, OrganizationCreatePayload, OrganizationResponse } from '@shared-services';
import { injectEnvironment } from '@shared-services';

/** @deprecated Use Organization from @shared-services (models/organization) */
export type IOrganization = Pick<Organization, 'id' | 'name'> & Record<string, unknown>;

export interface OrganizationListParams {
  userId?: string;
  email?: string;
}

@Injectable({
  providedIn: 'root',
})
export class OrganizationApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;

  constructor(
    private session: SessionFacade,
    private http: HttpClient,
    private userContext: UserContextService,
    private appContext: AppContextService
  ) {}

  getOrganizations() {
    return this.http
      .get<{ data: Organization[] } | Organization[]>(`${this._apiUrl}organization/get`)
      .pipe(catchError(handleHttpError));
  }

  saveOrganization(payload: OrganizationCreatePayload) {
    return this.http
      .post<OrganizationResponse | Organization>(`${this._apiUrl}organization/save`, payload)
      .pipe(
        map((res: any) => res?.data ?? res),
        catchError(handleHttpError)
      );
  }

  /** @deprecated Use saveOrganization with OrganizationCreatePayload */
  saveUserInfo(registrationInfo: OrganizationCreatePayload) {
    return this.saveOrganization(registrationInfo);
  }

  updatePassword(updatePassword: { email: string; password: string }) {
    const interceptor: { [key: string]: string } = { responseType: 'text' };
    return this.http
      .post<string>(`${this._apiUrl}organization/forgot-password`, updatePassword, interceptor)
      .pipe(catchError(handleHttpError));
  }

  validateOtp(updatePassword: { email: string; otp: string; password: string }) {
    const interceptor: { [key: string]: string } = { responseType: 'text' };
    return this.http
      .post<string>(`${this._apiUrl}organization/confirm-password`, updatePassword, interceptor)
      .pipe(catchError(handleHttpError));
  }

  /** Orgs the authenticated user belongs to (requires Bearer JWT + x-app-id + user_id). */
  listOrganizationsForUser(params: OrganizationListParams = {}) {
    return from(this.appContext.ensureAppId()).pipe(
      switchMap(() => {
        const userContext = this.resolveListUserContext(params);
        if (!userContext.userId) {
          return throwError(
            () => new Error('User id is required to list organizations for the current user.')
          );
        }

        let httpParams = new HttpParams().set('user_id', userContext.userId);
        if (userContext.email) {
          httpParams = httpParams.set('email', userContext.email);
        }

        return this.http.get<{
          data: Array<{ organization: Organization; membership?: Record<string, unknown> }>;
        }>(`${this._apiUrl}organization/get-for-users`, { params: httpParams });
      }),
      catchError(handleHttpError)
    );
  }

  private resolveListUserContext(params: OrganizationListParams): { userId: string; email: string } {
    const sessionUser = this.readUserFromSession();
    const activeUser = this.userContext.loginedUserInfo ?? sessionUser;

    const userId = params.userId ?? activeUser?.id ?? '';
    const email =
      params.email ??
      activeUser?.email ??
      activeUser?.contact?.email ??
      '';

    return { userId, email };
  }

  private readUserFromSession(): UserModel | null {
    return this.session.loginDetailsValue;
  }

  /** Login as organization - returns org data with role 'organization' */
  login(credentials: { email: string; password: string }) {
    return this.http
      .post<any>(`${this._apiUrl}organization/login`, credentials)
      .pipe(catchError(handleHttpError));
  }

  /** Update organization profile */
  update(orgInfo: Partial<Organization> & { id: string }) {
    return this.http
      .put<OrganizationResponse | Organization>(`${this._apiUrl}organization/update`, orgInfo)
      .pipe(
        map((res: any) => res?.data ?? res),
        catchError(handleHttpError)
      );
  }
}
