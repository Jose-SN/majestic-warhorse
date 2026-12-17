import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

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

/** A student whose graded average is low, with the assessment that hurt most. */
export interface IReportFollowUp {
  studentId: string;
  avgScorePercent: number;
  attempts: number;
  weakestAssessment: string | null;
  courseTitle: string | null;
}

/** The assessment with the best average among those that have graded attempts. */
export interface IReportTopAssessment {
  assessmentId: string;
  title: string;
  courseTitle: string | null;
  gradedAttempts: number;
  avgScorePercent: number;
  passRatePercent: number;
}

export interface ICourseReport {
  summary: IReportSummary;
  courses: IReportCourseRow[];
  /** Organization level only (absent on a teacher's report). */
  followUps?: IReportFollowUp[];
  topAssessment?: IReportTopAssessment | null;
}

export interface IReportAssessmentRow {
  assessmentId: string;
  title: string;
  status: string;
  courseId: string;
  courseTitle: string | null;
  /** Creator (teacher) of the course the assessment belongs to. */
  courseCreatedBy: string | null;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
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
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /**
   * The signed-in role decides the scope on the server. An organization admin
   * may pass `teacherId` to read one teacher's report (read-only).
   */
  getCourseReport(teacherId?: string): Observable<ICourseReport> {
    const qs = teacherId ? `?teacher_id=${encodeURIComponent(teacherId)}` : '';
    return this.http
      .get<IReportResponse<ICourseReport>>(`${this.apiUrl}reports/courses${qs}`)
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
