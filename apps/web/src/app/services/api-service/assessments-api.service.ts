import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export type AssessmentQuestionType = 'single' | 'multiple' | 'truefalse' | 'short';
export type AssessmentFeedbackMode = 'immediate' | 'after_submit' | 'never';
export type AssessmentStatus = 'draft' | 'published' | 'archived';
export type AttemptStatus = 'in_progress' | 'submitted' | 'graded';

export interface IAssessmentOption {
  id: string;
  text: string;
}

export interface IAssessmentQuestion {
  id: string;
  assessmentId: string;
  prompt: string;
  type: AssessmentQuestionType;
  options: IAssessmentOption[];
  correct: string[];
  explanation?: string | null;
  points: number;
  position: number;
}

/** Question served to a student taking the assessment — no answer key. */
export interface IAssessmentQuestionPublic {
  id: string;
  prompt: string;
  type: AssessmentQuestionType;
  options: IAssessmentOption[];
  points: number;
  position: number;
}

export interface IAssessment {
  id: string;
  courseId: string;
  organizationId?: string | null;
  title: string;
  description?: string | null;
  timeLimitSeconds?: number | null;
  passMarkPercent: number;
  maxAttempts?: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  feedbackMode: AssessmentFeedbackMode;
  status: AssessmentStatus;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
  questions?: IAssessmentQuestion[];
}

export interface IAssessmentAttempt {
  id: string;
  assessmentId: string;
  userId: string;
  courseId: string;
  attemptNumber: number;
  status: AttemptStatus;
  startedAt: string;
  expiresAt?: string | null;
  submittedAt?: string | null;
  scorePoints?: number | null;
  maxPoints?: number | null;
  scorePercent?: number | null;
  passed?: boolean | null;
  needsManualGrading: boolean;
}

export interface IAttemptSession {
  attempt: IAssessmentAttempt;
  questions: IAssessmentQuestionPublic[];
}

export interface IAttemptAnswerInput {
  questionId: string;
  response: string[];
}

export interface IAttemptQuestionResult {
  questionId: string;
  prompt?: string;
  type?: AssessmentQuestionType;
  options?: IAssessmentOption[];
  response: string[];
  isCorrect?: boolean | null;
  pointsAwarded: number;
  correct?: string[];
  explanation?: string | null;
}

export interface IAttemptResult {
  attempt: IAssessmentAttempt;
  results: IAttemptQuestionResult[];
  feedbackReleased: boolean;
  /** True when the attempt was submitted past its time limit, so answers did not count. */
  expired?: boolean;
}

export interface IAssessmentReport {
  assessmentId: string;
  title: string;
  totalAttempts: number;
  uniqueStudents: number;
  averageScorePercent: number;
  passRatePercent: number;
  passMarkPercent: number;
}

/** A teacher's written note on one attempt. */
export interface IAttemptFeedback {
  note: string;
  authorId: string;
  updatedAt: string;
}

/** One graded attempt, as listed for staff and for the student's own history. */
export interface ISubmissionAttempt {
  id: string;
  attemptNumber: number;
  status: AttemptStatus;
  submittedAt: string | null;
  scorePoints: number | null;
  maxPoints: number | null;
  scorePercent: number | null;
  passed: boolean | null;
}

export interface ISubmissionStudent {
  userId: string;
  attempts: ISubmissionAttempt[];
}

export interface IAssessmentContext {
  assessmentId: string;
  title: string;
  status: AssessmentStatus;
  passMarkPercent: number;
  timeLimitSeconds: number | null;
  courseId: string;
  courseTitle: string | null;
  courseCreatedBy: string | null;
  organizationId: string | null;
  questionCount: number;
}

export interface IAssessmentSubmissions {
  assessment: IAssessmentContext;
  students: ISubmissionStudent[];
}

/** Staff view of one attempt: always carries the answer key. */
export interface IStaffAttemptDetail {
  attempt: ISubmissionAttempt;
  userId: string;
  assessmentId: string;
  passMarkPercent: number;
  results: IAttemptQuestionResult[];
  feedback: IAttemptFeedback | null;
}

/** A published assessment on one of the signed-in student's courses. */
export interface IMyAssessment {
  assessmentId: string;
  title: string;
  courseId: string;
  courseTitle: string | null;
  questionCount: number;
  timeLimitSeconds: number | null;
  passMarkPercent: number;
  maxAttempts: number | null;
  attemptsUsed: number;
  bestScorePercent: number | null;
  passed: boolean;
  inProgress: boolean;
  lastAttemptId: string | null;
}

export interface IMyAttempt extends ISubmissionAttempt {
  feedback: IAttemptFeedback | null;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for the assessment engine. Called only by AssessmentsEffects
 * (component → facade → store → effect → api). Snake_case request bodies match
 * the backend; responses are already camelCase.
 */
@Injectable({ providedIn: 'root' })
export class AssessmentsApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  listByCourse(courseId: string, scope: 'author' | 'student'): Observable<IAssessment[]> {
    return this.http
      .get<ApiResponse<IAssessment[]>>(
        `${this.apiUrl}assessments?course_id=${courseId}&scope=${scope}`
      )
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  getDetail(id: string): Observable<IAssessment> {
    return this.http
      .get<ApiResponse<IAssessment>>(`${this.apiUrl}assessments/${id}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  create(payload: Partial<IAssessment>): Observable<IAssessment> {
    return this.http
      .post<ApiResponse<IAssessment>>(`${this.apiUrl}assessments`, this.toBody(payload))
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  update(id: string, payload: Partial<IAssessment>): Observable<IAssessment> {
    return this.http
      .put<ApiResponse<IAssessment>>(`${this.apiUrl}assessments/${id}`, this.toBody(payload))
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  remove(id: string): Observable<{ id: string }> {
    return this.http
      .delete<ApiResponse<{ id: string }>>(`${this.apiUrl}assessments/${id}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  addQuestion(
    assessmentId: string,
    question: Partial<IAssessmentQuestion>
  ): Observable<IAssessmentQuestion> {
    return this.http
      .post<ApiResponse<IAssessmentQuestion>>(
        `${this.apiUrl}assessments/${assessmentId}/questions`,
        question
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  updateQuestion(
    questionId: string,
    question: Partial<IAssessmentQuestion>
  ): Observable<IAssessmentQuestion> {
    return this.http
      .put<ApiResponse<IAssessmentQuestion>>(
        `${this.apiUrl}assessments/questions/${questionId}`,
        question
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  deleteQuestion(questionId: string): Observable<{ id: string }> {
    return this.http
      .delete<ApiResponse<{ id: string }>>(`${this.apiUrl}assessments/questions/${questionId}`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  startAttempt(assessmentId: string, userId: string, courseId?: string): Observable<IAttemptSession> {
    return this.http
      .post<ApiResponse<IAttemptSession>>(`${this.apiUrl}assessments/${assessmentId}/attempts`, {
        user_id: userId,
        course_id: courseId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  submitAttempt(
    attemptId: string,
    userId: string,
    answers: IAttemptAnswerInput[]
  ): Observable<IAttemptResult> {
    return this.http
      .post<ApiResponse<IAttemptResult>>(
        `${this.apiUrl}assessments/attempts/${attemptId}/submit`,
        { user_id: userId, answers }
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  reviewAttempt(attemptId: string, userId: string): Observable<IAttemptResult> {
    return this.http
      .get<ApiResponse<IAttemptResult>>(
        `${this.apiUrl}assessments/attempts/${attemptId}?user_id=${userId}`
      )
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  myAttempts(userId: string, courseId: string): Observable<IAssessmentAttempt[]> {
    return this.http
      .get<ApiResponse<IAssessmentAttempt[]>>(
        `${this.apiUrl}assessments/attempts/mine?user_id=${userId}&course_id=${courseId}`
      )
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  getReport(id: string): Observable<IAssessmentReport> {
    return this.http
      .get<ApiResponse<IAssessmentReport>>(`${this.apiUrl}assessments/${id}/report`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  getSubmissions(assessmentId: string): Observable<IAssessmentSubmissions> {
    return this.http
      .get<ApiResponse<IAssessmentSubmissions>>(`${this.apiUrl}assessments/${assessmentId}/submissions`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  getAttemptDetail(attemptId: string): Observable<IStaffAttemptDetail> {
    return this.http
      .get<ApiResponse<IStaffAttemptDetail>>(`${this.apiUrl}assessments/attempts/${attemptId}/detail`)
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  saveFeedback(attemptId: string, note: string): Observable<IAttemptFeedback> {
    return this.http
      .put<ApiResponse<IAttemptFeedback>>(`${this.apiUrl}assessments/attempts/${attemptId}/feedback`, { note })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  listMine(): Observable<IMyAssessment[]> {
    return this.http.get<ApiResponse<IMyAssessment[]>>(`${this.apiUrl}assessments/mine`).pipe(
      map((res) => res.data ?? []),
      catchError(this.commonService.handleError)
    );
  }

  myAttemptsFor(assessmentId: string): Observable<IMyAttempt[]> {
    return this.http
      .get<ApiResponse<IMyAttempt[]>>(`${this.apiUrl}assessments/${assessmentId}/my-attempts`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  private toBody(payload: Partial<IAssessment>): Record<string, unknown> {
    return {
      course_id: payload.courseId,
      organization_id: payload.organizationId,
      title: payload.title,
      description: payload.description,
      time_limit_seconds: payload.timeLimitSeconds,
      pass_mark_percent: payload.passMarkPercent,
      max_attempts: payload.maxAttempts,
      shuffle_questions: payload.shuffleQuestions,
      shuffle_options: payload.shuffleOptions,
      feedback_mode: payload.feedbackMode,
      status: payload.status,
    };
  }
}
