import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map } from 'rxjs';
import { UserLoginResponse, handleHttpError } from '@shared-services';
import { IRegistrationModel } from '@shared-services';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class RegistrationApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;

  constructor(
    private http: HttpClient
  ) {}
  public saveUserInfo(registrationInfo: IRegistrationModel) {
    return this.http
      .post<{ data: UserLoginResponse } | UserLoginResponse>(`${this._apiUrl}user/save`, registrationInfo)
      .pipe(
        map((res: any) => res.data || res),
        catchError(handleHttpError)
      );
  }
}
