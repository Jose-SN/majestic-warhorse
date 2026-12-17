import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { IEnrollment } from './enrollment-api.service';
import { injectEnvironment } from '@shared-services';

export type PaymentIntentStatus =
  | 'requires_confirmation'
  | 'succeeded'
  | 'failed'
  | 'canceled';

/** A demo-gateway payment intent for a paid course. */
export interface IPaymentIntent {
  id: string;
  reference: string;
  provider: string;
  userId: string;
  courseId: string;
  organizationId?: string | null;
  amount: number;
  currency: string;
  status: PaymentIntentStatus;
  clientSecret: string;
  failureReason?: string | null;
}

/** Result of confirming a payment: the settled intent plus the granted enrolment. */
export interface IPaymentConfirmResult {
  intent: IPaymentIntent;
  enrollment: IEnrollment;
}

interface IPaymentResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for the demo payment gateway. Called only by PaymentsEffects
 * (component → facade → store → effect → api). Bearer token and x-app-id are
 * injected globally by HeaderInterceptors.
 */
@Injectable({ providedIn: 'root' })
export class PaymentsApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /** Create a demo payment intent for a paid course. */
  createIntent(
    userId: string,
    courseId: string,
    organizationId?: string
  ): Observable<IPaymentIntent> {
    return this.http
      .post<IPaymentResponse<IPaymentIntent>>(`${this.apiUrl}payments/intent`, {
        user_id: userId,
        course_id: courseId,
        organization_id: organizationId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Confirm a demo payment with a (demo) card and grant access. */
  confirm(
    reference: string,
    userId: string,
    card: string
  ): Observable<IPaymentConfirmResult> {
    return this.http
      .post<IPaymentResponse<IPaymentConfirmResult>>(`${this.apiUrl}payments/confirm`, {
        reference,
        user_id: userId,
        card,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }
}
