import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class ApplicationApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getApplications() {
    return this.http
      .get<any>(`${this._apiUrl}application/get`)
      .pipe(catchError(this.commonService.handleError));
  }
}
