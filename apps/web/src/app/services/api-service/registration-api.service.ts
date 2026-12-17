import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map } from 'rxjs';
import { UserLoginResponse } from '@shared-services';
import { IRegistrationModel } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class RegistrationApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}
  public saveUserInfo(registrationInfo: IRegistrationModel) {
    return this.http
      .post<{ data: UserLoginResponse } | UserLoginResponse>(`${this._apiUrl}user/save`, registrationInfo)
      .pipe(
        map((res: any) => res.data || res),
        catchError(this.commonService.handleError)
      );
  }
}
