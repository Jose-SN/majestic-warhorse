import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export type EnrollmentPaymentStatus = 'free' | 'pending' | 'paid';

export interface IEnrollment {
  id: string;
  user_id: string;
  course_id: string;
  organization_id?: string | null;
  payment_status: EnrollmentPaymentStatus;
  amount_paid?: number;
  currency?: string;
  payment_reference?: string | null;
  enrolled_at?: string;
  updated_at?: string;
}

/** Enrolment + computed access for one (user, course). */
export interface IEnrollmentAccess {
  enrolled: boolean;
  access: boolean;
  payment_status: EnrollmentPaymentStatus | null;
  enrollment: IEnrollment | null;
}

/** Per-row outcome of a group assignment: every input id lands in one list. */
export interface IBulkEnrollResult {
  courseId: string;
  total: number;
  enrolled: string[];
  skipped: { userId: string; reason: string }[];
  failed: { userId: string; error: string }[];
}

interface IEnrollmentResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for the enrollment backend. Called only by EnrollmentEffects
 * (component → facade → store → effect → api). Bearer token and x-app-id are
 * injected globally by HeaderInterceptors.
 */
@Injectable({ providedIn: 'root' })
export class EnrollmentApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /** The current user's enrollments. */
  getMyEnrollments(userId: string): Observable<IEnrollment[]> {
    return this.http
      .get<IEnrollmentResponse<IEnrollment[]>>(`${this.apiUrl}enrollment/mine?user_id=${userId}`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  /** Enrolment + computed access for one course. */
  checkAccess(userId: string, courseId: string): Observable<IEnrollmentAccess> {
    return this.http
      .get<IEnrollmentResponse<IEnrollmentAccess>>(
        `${this.apiUrl}enrollment/check?user_id=${userId}&course_id=${courseId}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Enrol in a free course. */
  enroll(userId: string, courseId: string, organizationId?: string): Observable<IEnrollment> {
    return this.http
      .post<IEnrollmentResponse<IEnrollment>>(`${this.apiUrl}enrollment/enroll`, {
        user_id: userId,
        course_id: courseId,
        organization_id: organizationId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Purchase + enrol in a paid course. */
  purchase(
    userId: string,
    courseId: string,
    paymentReference?: string,
    organizationId?: string
  ): Observable<IEnrollment> {
    return this.http
      .post<IEnrollmentResponse<IEnrollment>>(`${this.apiUrl}enrollment/purchase`, {
        user_id: userId,
        course_id: courseId,
        organization_id: organizationId,
        payment_reference: paymentReference,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Instructor/admin group assignment: enrol a set of students into a course. */
  bulkEnroll(
    courseId: string,
    userIds: string[],
    organizationId?: string
  ): Observable<IBulkEnrollResult> {
    return this.http
      .post<IEnrollmentResponse<IBulkEnrollResult>>(`${this.apiUrl}enrollment/bulk`, {
        course_id: courseId,
        user_ids: userIds,
        organization_id: organizationId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Unenroll from a course. */
  unenroll(userId: string, courseId: string): Observable<{ success: boolean; message?: string }> {
    return this.http
      .delete<{ success: boolean; message?: string }>(
        `${this.apiUrl}enrollment/${courseId}?user_id=${userId}`
      )
      .pipe(catchError(this.commonService.handleError));
  }
}
