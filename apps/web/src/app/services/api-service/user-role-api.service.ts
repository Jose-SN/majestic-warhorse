import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CourseApiResponse, UserRoleOverview } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface UserRoleSavePayload {
  organization_id: string;
  user_id?: string;
  role_code: 'teacher' | 'student' | 'org_admin';
  status?: string;
  first_name?: string;
  last_name?: string;
  contact?: { email?: string; phone?: string };
}

/** The caller's learning context, resolved by the server from the token. */
export interface MyLearningContext {
  user_id: string;
  mode: 'organization' | 'personal';
  organization_id: string | null;
  role_codes: string[];
  permissions: string[];
}

/** A capability and the roles that hold it (read-only; fixed by the platform). */
export interface ICapability {
  code: string;
  name: string;
  description?: string | null;
  roleCodes: string[];
}

export interface ICapabilityMatrix {
  roles: { code: string; name: string }[];
  capabilities: ICapability[];
}

@Injectable({ providedIn: 'root' })
export class UserRoleApiService {
  private readonly environment = injectEnvironment();
  private readonly _apiUrl = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getOverview(organizationId: string, userId: string): Observable<UserRoleOverview | null> {
    const params = new HttpParams()
      .set('organization_id', organizationId)
      .set('user_id', userId);
    return this.http
      .get<CourseApiResponse<UserRoleOverview[]>>(`${this._apiUrl}user-role/get-overview`, { params })
      .pipe(
        map((res) => {
          const data = res?.data ?? [];
          const list = Array.isArray(data) ? data : [data];
          return list.find((o) => o.organization_id === organizationId && o.user_id === userId) ?? list[0] ?? null;
        }),
        catchError(this.commonService.handleError)
      );
  }

  getPermissions(organizationId: string, userId: string): Observable<string[]> {
    const params = new HttpParams()
      .set('organization_id', organizationId)
      .set('user_id', userId);
    return this.http
      .get<CourseApiResponse<{ permissions?: string[] } | string[]>>(`${this._apiUrl}user-role/permissions`, {
        params,
      })
      .pipe(
        map((res) => {
          const data = res?.data;
          if (Array.isArray(data)) return data as string[];
          return (data as { permissions?: string[] })?.permissions ?? [];
        }),
        catchError(this.commonService.handleError)
      );
  }

  /** Who the caller is acting as for the current context headers (token-derived). */
  getMyContext(): Observable<MyLearningContext> {
    return this.http
      .get<CourseApiResponse<MyLearningContext>>(`${this._apiUrl}user-role/me/context`)
      .pipe(
        map((res) => {
          if (!res.data) throw new Error('The server returned no learning context');
          return res.data;
        }),
        catchError(this.commonService.handleError)
      );
  }

  /** Self-serve: become an independent teacher with no organization. */
  becomeTeacher(): Observable<{ created: boolean }> {
    return this.http
      .post<CourseApiResponse<{ created: boolean }>>(`${this._apiUrl}user-role/become-teacher`, {})
      .pipe(
        map((res) => ({ created: !!res.data?.created })),
        catchError(this.commonService.handleError)
      );
  }

  listRoles(): Observable<unknown[]> {
    return this.http.get<CourseApiResponse<unknown[]>>(`${this._apiUrl}user-role/roles`).pipe(
      map((res) => (Array.isArray(res?.data) ? res.data : [])),
      catchError(this.commonService.handleError)
    );
  }

  getCapabilityMatrix(): Observable<ICapabilityMatrix> {
    return this.http
      .get<CourseApiResponse<ICapabilityMatrix>>(`${this._apiUrl}user-role/capability-matrix`)
      .pipe(
        map((res) => res.data ?? { roles: [], capabilities: [] }),
        catchError(this.commonService.handleError)
      );
  }

  listPermissionCatalog(): Observable<unknown[]> {
    return this.http
      .get<CourseApiResponse<unknown[]>>(`${this._apiUrl}user-role/permission-catalog`)
      .pipe(
        map((res) => (Array.isArray(res?.data) ? res.data : [])),
        catchError(this.commonService.handleError)
      );
  }

  saveRole(payload: UserRoleSavePayload): Observable<CourseApiResponse<unknown>> {
    return this.http
      .post<CourseApiResponse<unknown>>(`${this._apiUrl}user-role/save`, payload)
      .pipe(catchError(this.commonService.handleError));
  }
}
