import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { environment } from 'src/environments/environment';

export interface ICertificate {
  id: string;
  userId: string;
  courseId: string;
  serial: string;
  issuedAt?: string;
}

export interface ICertificateTemplate {
  organization_id: string;
  title: string;
  subtitle: string;
  signatory_name: string;
  signatory_title: string;
  footer_note: string;
}

export interface ICertificateEligibility {
  eligible: boolean;
  completionPercent: number;
  requiredPercent: number;
  requiresAssessment: boolean;
  assessmentMet: boolean;
  issued: boolean;
  certificate: ICertificate | null;
}

interface ICertResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for certificates. Called only by CertificatesEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class CertificatesApiService {
  private readonly apiUrl: string = environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getMine(userId: string): Observable<ICertificate[]> {
    return this.http
      .get<ICertResponse<ICertificate[]>>(`${this.apiUrl}certificates/mine?user_id=${userId}`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  check(userId: string, courseId: string): Observable<ICertificateEligibility> {
    return this.http
      .get<ICertResponse<ICertificateEligibility>>(
        `${this.apiUrl}certificates/check?user_id=${userId}&course_id=${courseId}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  getTemplate(organizationId: string): Observable<ICertificateTemplate> {
    return this.http
      .get<ICertResponse<ICertificateTemplate>>(
        `${this.apiUrl}certificates/template?organization_id=${encodeURIComponent(organizationId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  saveTemplate(template: ICertificateTemplate): Observable<ICertificateTemplate> {
    return this.http.put<ICertResponse<ICertificateTemplate>>(`${this.apiUrl}certificates/template`, template).pipe(
      map((res) => res.data),
      catchError(this.commonService.handleError)
    );
  }

  issue(userId: string, courseId: string): Observable<ICertificate> {
    return this.http
      .post<ICertResponse<ICertificate>>(`${this.apiUrl}certificates/issue`, {
        user_id: userId,
        course_id: courseId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }
}
