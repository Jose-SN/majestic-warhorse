import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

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
  /** 'teacher' when the server limited the history to the viewer's own courses. */
  scope?: 'full' | 'teacher';
}

export interface ITeacherRosterStudent {
  studentId: string;
  /** Assigned on the People page (false = linked only by enrolment). */
  assigned: boolean;
  coursesEnrolled: number;
  coursesCompleted: number;
  averageCompletion: number;
  certificates: number;
  lastEnrolledAt: string | null;
}

export interface ITeacherSession {
  id: string;
  title: string;
  courseTitle: string | null;
  scheduledStart: string;
  status: string;
  attendees: number;
  hasReplay: boolean;
}

export interface ITeacherCourse {
  courseId: string;
  title: string | null;
  chapters: number;
  lessons: number;
  students: number;
}

export interface ITeacherRoster {
  teacherId: string;
  students: ITeacherRosterStudent[];
  teaching: { sessionsHosted: number; courses: ITeacherCourse[]; sessions: ITeacherSession[] };
  stats: { students: number; averageCompletion: number; coursesCompleted: number; certificates: number };
}

export interface IOrgTeacher {
  teacherId: string;
  courses: number;
  students: number;
  averageCompletion: number;
  sessionsHosted: number;
}

export interface IOrgStudent {
  studentId: string;
  coursesEnrolled: number;
  coursesCompleted: number;
  averageCompletion: number;
  /** Null when the student has no scored attempts. */
  averageScorePercent: number | null;
  attempts: number;
  certificates: number;
}

export interface IOrgOverview {
  organizationId: string;
  teachers: IOrgTeacher[];
  students: IOrgStudent[];
  stats: { teachers: number; students: number; averageCompletion: number; averageScorePercent: number };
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
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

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

  getTeacherRoster(teacherId: string): Observable<ITeacherRoster> {
    return this.http
      .get<ILHResponse<ITeacherRoster>>(
        `${this.apiUrl}learning-history/teacher/${encodeURIComponent(teacherId)}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  getOrgOverview(): Observable<IOrgOverview> {
    return this.http
      .get<ILHResponse<IOrgOverview>>(`${this.apiUrl}learning-history/organization`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }
}
