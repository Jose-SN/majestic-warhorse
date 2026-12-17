import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class ApplicationApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.iamApi;

  constructor(
    private http: HttpClient
  ) {}

  getApplications() {
    return this.http
      .get<any>(`${this._apiUrl}application/get`)
      .pipe(catchError(handleHttpError));
  }
}
