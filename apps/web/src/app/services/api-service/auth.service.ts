import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, lastValueFrom, map, of } from 'rxjs';
import { UserLogin, UserLoginResponse, UserModel } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { IPassWordUpdate } from '@shared-services';
import { SessionFacade } from '@web-app/store/session/session.facade';
import { injectEnvironment } from '@shared-services';
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;
  constructor(
    private http: HttpClient,
    private commonService: CommonService,
    private session: SessionFacade
  ) {
    const loginedInfo = this.session.loginDetailsValue;
    if (loginedInfo) {
      this.commonService.loginedUserInfo = loginedInfo;
    }
  }

  getAllUsers(): Promise<UserModel[]> {
    return lastValueFrom(
      this.http.get<{ data: UserModel[] }>(`${this._apiUrl}user/get`).pipe(
        map((res) => res.data || res),
        catchError(this.commonService.handleError)
      )
    );
  }

  getUsersByOrganization(organizationId: string): Promise<UserModel[]> {
    const params = organizationId ? { organization_id: organizationId } : undefined;
    return lastValueFrom(
      this.http.get<{ data: UserModel[] }>(`${this._apiUrl}user/get`, { params }).pipe(
        map((res) => {
          const data = (res as { data?: UserModel[] })?.data ?? res;
          return Array.isArray(data) ? data : [];
        }),
        catchError(() => of([]))
      )
    );
  }

  async resolveUsersForOrganization(
    organizationId: string,
    cached: UserModel[] = []
  ): Promise<UserModel[]> {
    if (organizationId) {
      const orgUsers = await this.getUsersByOrganization(organizationId);
      if (orgUsers.length) {
        return orgUsers;
      }
    }

    if (cached.length) {
      return cached;
    }

    try {
      return await this.getAllUsers();
    } catch {
      return cached;
    }
  }

  getUserById(userId: string): Promise<UserModel | null> {
    if (!userId) {
      return Promise.resolve(null);
    }

    return lastValueFrom(
      this.http
        .get<{ data: UserModel[] | UserModel }>(`${this._apiUrl}user/get`, {
          params: { id: userId },
        })
        .pipe(
          map((res) => {
            const data = (res as { data?: UserModel[] | UserModel })?.data ?? res;
            const list = Array.isArray(data) ? data : data ? [data as UserModel] : [];
            return list.find((user) => user?.id === userId) ?? list[0] ?? null;
          }),
          catchError(() => of(null))
        )
    );
  }
  loginUser(loginInfo: UserLogin) {
    return this.http
      .post<any>(`${this._apiUrl}user/login`, loginInfo)//{ success: boolean, data: UserModel }
      .pipe(
        // map((res: any) => res.success ? res.data : res),
        catchError(this.commonService.handleError)
      );
  }
  updatePassword(updatePassword: IPassWordUpdate) {
    const interceptor: { [key: string]: string } = { responseType: 'text' };
    return this.http
      .post<string>(`${this._apiUrl}user/forgot-password`, updatePassword, interceptor)
      .pipe(catchError(this.commonService.handleError));
  }
  validateOtp(updatePassword: IPassWordUpdate) {
    const interceptor: { [key: string]: string } = { responseType: 'text' };
    return this.http
      .post<string>(`${this._apiUrl}user/confirm-password`, updatePassword, interceptor)
      .pipe(catchError(this.commonService.handleError));
  }
  public updateUserInfo(userInfo: any) {
    const userId = userInfo.id;
    if (!userId) {
      throw new Error('User ID is required for update');
    }
    return this.http
      .put<{ data: UserLoginResponse } | UserLoginResponse>(`${this._apiUrl}user/update`, userInfo)
      .pipe(
        map((res: any) => res.data || res),
        catchError(this.commonService.handleError)
      );
  }
}