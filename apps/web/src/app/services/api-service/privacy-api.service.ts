import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface IPersonalDataExport {
  userId: string;
  generatedAt: string;
  sources: string[];
  data: Record<string, unknown[]>;
}

export interface IErasureResult {
  userId: string;
  erasedAt: string;
  removed: Record<string, number>;
  pseudonymised: Record<string, number>;
}

interface IPrivacyResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for GDPR export/erasure. Called only by PrivacyEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class PrivacyApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  exportData(userId: string): Observable<IPersonalDataExport> {
    return this.http
      .get<IPrivacyResponse<IPersonalDataExport>>(
        `${this.apiUrl}privacy/export?user_id=${encodeURIComponent(userId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  deleteData(userId: string): Observable<IErasureResult> {
    return this.http
      .post<IPrivacyResponse<IErasureResult>>(`${this.apiUrl}privacy/delete`, {
        user_id: userId,
        confirm: true,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }
}
