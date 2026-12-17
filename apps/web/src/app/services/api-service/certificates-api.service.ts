import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface ICertificate {
  id: string;
  userId: string;
  courseId: string;
  serial: string;
  issuedAt?: string;
  /** Present on the learner's list (`getMine`). */
  courseTitle?: string | null;
  /** The org admin who awarded it; absent when the learner earned it. */
  issuedBy?: string | null;
}

/** The API returns snake_case certificate rows; accept either casing. */
function toCertificate(raw: Record<string, unknown> | null | undefined): ICertificate | null {
  if (!raw) {
    return null;
  }
  const str = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      if (typeof raw[key] === 'string') {
        return raw[key] as string;
      }
    }
    return undefined;
  };
  return {
    id: str('id') ?? '',
    userId: str('userId', 'user_id') ?? '',
    courseId: str('courseId', 'course_id') ?? '',
    serial: str('serial') ?? '',
    issuedAt: str('issuedAt', 'issued_at'),
    courseTitle: str('courseTitle', 'course_title') ?? null,
    issuedBy: str('issuedBy', 'issued_by') ?? null,
  };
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

/** An organization's issued certificates and the courses it can award. */
export interface IOrgCertificates {
  certificates: ICertificate[];
  courses: { id: string; title: string }[];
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
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getMine(userId: string): Observable<ICertificate[]> {
    return this.http
      .get<ICertResponse<Record<string, unknown>[]>>(`${this.apiUrl}certificates/mine?user_id=${userId}`)
      .pipe(
        map((res) => (res.data ?? []).map(toCertificate).filter((c): c is ICertificate => c !== null)),
        catchError(this.commonService.handleError)
      );
  }

  check(userId: string, courseId: string): Observable<ICertificateEligibility> {
    return this.http
      .get<ICertResponse<ICertificateEligibility>>(
        `${this.apiUrl}certificates/check?user_id=${userId}&course_id=${courseId}`
      )
      .pipe(
        map((res) => ({
          ...res.data,
          certificate: toCertificate(res.data?.certificate as unknown as Record<string, unknown>),
        })),
        catchError(this.commonService.handleError)
      );
  }

  /** Org admins: every certificate issued for the organization's courses, and its courses. */
  getOrganization(): Observable<IOrgCertificates> {
    return this.http
      .get<ICertResponse<{ certificates?: Record<string, unknown>[]; courses?: { id: string; title: string }[] }>>(
        `${this.apiUrl}certificates/organization`
      )
      .pipe(
        map((res) => ({
          certificates: (res.data?.certificates ?? [])
            .map(toCertificate)
            .filter((c): c is ICertificate => c !== null),
          courses: res.data?.courses ?? [],
        })),
        catchError(this.commonService.handleError)
      );
  }

  /** Org admins: award a certificate to a student, skipping the completion rules. */
  award(userId: string, courseId: string, issuedAt?: string): Observable<ICertificate> {
    return this.http
      .post<ICertResponse<Record<string, unknown>>>(`${this.apiUrl}certificates/award`, {
        user_id: userId,
        course_id: courseId,
        ...(issuedAt ? { issued_at: issuedAt } : {}),
      })
      .pipe(
        map((res) => toCertificate(res.data) as ICertificate),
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
      .post<ICertResponse<Record<string, unknown>>>(`${this.apiUrl}certificates/issue`, {
        user_id: userId,
        course_id: courseId,
      })
      .pipe(
        map((res) => toCertificate(res.data) as ICertificate),
        catchError(this.commonService.handleError)
      );
  }
}
