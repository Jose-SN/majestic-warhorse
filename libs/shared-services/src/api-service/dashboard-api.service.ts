import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

/** HTTP calls for `dashboard/*`. */
@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly environment = injectEnvironment();
  private readonly http = inject(HttpClient);
  private readonly apiUrl = this.environment.majesticWarhorseApi;

  /** `query` is the role filter, for example `isTeacher=true&id=...`. */
  getDashboard(query: string): Observable<any> {
    return this.http
      .get<any>(`${this.apiUrl}dashboard/get?${query}`)
      .pipe(catchError(handleHttpError));
  }
}
