import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

/** HTTP calls for `dashboard/*`. */
@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly environment = injectEnvironment();
  private readonly http = inject(HttpClient);
  private readonly commonService = inject(CommonService);
  private readonly apiUrl = this.environment.majesticWarhorseApi;

  /** `query` is the role filter, for example `isTeacher=true&id=...`. */
  getDashboard(query: string): Observable<any> {
    return this.http
      .get<any>(`${this.apiUrl}dashboard/get?${query}`)
      .pipe(catchError(this.commonService.handleError));
  }
}
