import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { environment } from 'src/environments/environment';

export interface ILearningCourseProgress {
  courseId: string;
  courseTitle: string | null;
  enrolledAt?: string;
  paymentStatus?: string | null;
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  completed: boolean;
}

export interface ILearningAssessmentAttempt {
  attemptId: string;
  assessmentTitle: string | null;
  courseId: string | null;
  courseTitle: string | null;
  status: string;
  scorePercent: number | null;
  passed: boolean | null;
  startedAt?: string;
  submittedAt?: string | null;
}

export interface ILearningCertificate {
  id: string;
  courseId: string;
  courseTitle: string | null;
  serial: string;
  issuedAt?: string;
}

export interface ILearningStats {
  coursesEnrolled: number;
  coursesCompleted: number;
  assessmentsTaken: number;
  assessmentsPassed: number;
  averageScorePercent: number;
  certificatesEarned: number;
}

export interface ILearningTimelineEvent {
  type: 'enrolled' | 'assessment' | 'certificate';
  at: string;
  title: string;
  detail?: string;
  courseId?: string | null;
}

export interface ILearningHistory {
  courses: ILearningCourseProgress[];
  assessments: ILearningAssessmentAttempt[];
  certificates: ILearningCertificate[];
  stats: ILearningStats;
  timeline: ILearningTimelineEvent[];
}

interface ILHResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for a learner's aggregated history. Called only by
 * LearningHistoryEffects (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class LearningHistoryApiService {
  private readonly apiUrl: string = environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getForUser(userId: string): Observable<ILearningHistory> {
    return this.http
      .get<ILHResponse<ILearningHistory>>(
        `${this.apiUrl}learning-history?user_id=${encodeURIComponent(userId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }
}
