import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CourseApiResponse } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface AuditLogRow {
  id: string;
  actor_user_id?: string;
  actor_role?: string;
  organization_id?: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  summary?: string;
  created_at?: string;
}

@Injectable({ providedIn: 'root' })
export class AuditApiService {
  private readonly environment = injectEnvironment();
  private readonly base = `${this.environment.majesticWarhorseApi}audit-logs`;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  list(organizationId: string, limit = 50): Observable<AuditLogRow[]> {
    const params = new HttpParams().set('organization_id', organizationId).set('limit', String(limit));
    return this.http.get<CourseApiResponse<AuditLogRow[]>>(this.base, { params }).pipe(
      map((res) => res?.data ?? []),
      catchError(this.commonService.handleError)
    );
  }
}