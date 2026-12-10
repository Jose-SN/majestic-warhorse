import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { environment } from 'src/environments/environment';

export interface IReportCourseRow {
  courseId: string;
  courseTitle: string | null;
  status: string | null;
  createdBy: string | null;
  organizationId: string | null;
  enrolledCount: number;
  certificatesIssued: number;
  assessmentCount: number;
  gradedAttempts: number;
  avgScorePercent: number;
  passRatePercent: number;
}

export interface IReportSummary {
  totalCourses: number;
  publishedCourses: number;
  totalEnrolments: number;
  totalCertificates: number;
  totalGradedAttempts: number;
  averageScorePercent: number;
  passRatePercent: number;
}

export interface ICourseReport {
  summary: IReportSummary;
  courses: IReportCourseRow[];
}

export interface IReportAssessmentRow {
  assessmentId: string;
  title: string;
  status: string;
  courseId: string;
  courseTitle: string | null;
  questionCount: number;
  gradedAttempts: number;
  avgScorePercent: number;
  passRatePercent: number;
  createdAt: string;
}

interface IReportResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for instructor/admin reports. Called only by ReportingEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class ReportingApiService {
  private readonly apiUrl: string = environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getCourseReport(organizationId?: string, createdBy?: string): Observable<ICourseReport> {
    const params = new URLSearchParams();
    if (organizationId) params.set('organization_id', organizationId);
    if (createdBy) params.set('created_by', createdBy);
    const qs = params.toString();
    return this.http
      .get<IReportResponse<ICourseReport>>(`${this.apiUrl}reports/courses${qs ? `?${qs}` : ''}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Every assessment in the caller's scope (org admin: their org; instructor: own courses). */
  getAssessmentReport(): Observable<IReportAssessmentRow[]> {
    return this.http
      .get<IReportResponse<IReportAssessmentRow[]>>(`${this.apiUrl}reports/assessments`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }
}
