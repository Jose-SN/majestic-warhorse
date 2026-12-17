import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export type AiFeature =
  | 'tutor'
  | 'summary'
  | 'quiz'
  | 'flashcards'
  | 'explanation'
  | 'insights'
  | 'revision_plan'
  | 'teach_back'
  | 'instructor_insights';

export type AiFeedbackReason = 'incorrect' | 'unsuitable' | 'unsafe' | 'not_grounded' | 'other';
export type AiLayerStatus = 'ok' | 'skipped' | 'unavailable';

export interface IAiCitation {
  ref: string;
  kind: 'course' | 'lesson';
  fileId: string | null;
  fileName: string | null;
  chapterTitle: string | null;
  excerpt: string;
}

export interface IAiGroundedAnswer {
  kind: 'ai_generated';
  text: string;
  citations: IAiCitation[];
  grounded: boolean;
  notice: string;
}

export interface IAiQuizQuestion {
  prompt: string;
  type: 'single';
  options: { id: string; text: string }[];
  correct: string[];
  explanation: string;
  sourceRef: string;
}

export interface IAiQuiz {
  kind: 'ai_generated';
  questions: IAiQuizQuestion[];
  citations: IAiCitation[];
  notice: string;
}

export interface IAiFlashcards {
  kind: 'ai_generated';
  cards: { front: string; back: string; sourceRef: string }[];
  citations: IAiCitation[];
  notice: string;
}

export interface IAiTeachBack {
  kind: 'ai_generated';
  coverageEstimate: number;
  strengths: string[];
  gaps: string[];
  misconceptions: string[];
  followUpQuestions: string[];
  citations: IAiCitation[];
  notice: string;
}

export interface IAiLearningStep {
  order: number;
  action: 'review_missed' | 'continue_lesson' | 'take_assessment' | 'retake_assessment';
  label: string;
  reason: string;
  refId: string;
}

export interface IAiKnowledgeGap {
  type: 'assessment_below_pass' | 'missed_question' | 'lesson_incomplete';
  label: string;
  detail: string;
  refId: string;
}

export interface IAiLearnerInsights {
  measured: {
    kind: 'measured';
    lessonsTotal: number;
    lessonsCompleted: number;
    completionPercent: number;
    assessments: {
      assessmentId: string;
      title: string;
      passMarkPercent: number;
      attempts: number;
      bestPercent: number | null;
      latestPercent: number | null;
      passed: boolean;
    }[];
    knowledgeGaps: IAiKnowledgeGap[];
    recommendations: IAiLearningStep[];
    adaptivePath: IAiLearningStep[];
  };
  aiGenerated: IAiGroundedAnswer | null;
  aiStatus: AiLayerStatus;
  notice: string;
}

export interface IAiRevisionPlan {
  measured: {
    kind: 'measured';
    days: number;
    minutesPerDay: number;
    sessions: {
      day: number;
      minutes: number;
      items: { label: string; refId: string; type: IAiKnowledgeGap['type'] }[];
    }[];
  };
  aiGenerated: IAiGroundedAnswer | null;
  aiStatus: AiLayerStatus;
  notice: string;
}

export interface IAiInstructorInsights {
  measured: {
    kind: 'measured';
    enrolledLearners: number;
    assessments: {
      assessmentId: string;
      title: string;
      learners: number;
      attempts: number;
      averagePercent: number | null;
      passRatePercent: number | null;
    }[];
    mostMissedQuestions: {
      questionId: string;
      assessmentTitle: string;
      prompt: string;
      answered: number;
      missRatePercent: number;
    }[];
    lessons: { fileId: string; fileName: string; chapterTitle: string; learnersCompleted: number }[];
    classQuestionCount: number;
  };
  aiGenerated: IAiGroundedAnswer | null;
  aiStatus: AiLayerStatus;
  notice: string;
}

export interface IAiFeedbackReport {
  id: string;
  feature: AiFeature;
  reason: AiFeedbackReason;
  status: string;
  comment?: string | null;
  responseExcerpt?: string | null;
  createdAt: string;
}

export interface IAiFeedbackInput {
  courseId: string | null;
  feature: AiFeature;
  reason: AiFeedbackReason;
  comment?: string;
  responseExcerpt?: string;
}

interface IAiResponse<T> {
  success: boolean;
  data: T;
}

/**
 * HTTP client for `/ai-learning`. Called only by AiLearningEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class AiLearningApiService {
  private readonly environment = injectEnvironment();
  private readonly http = inject(HttpClient);
  private readonly commonService = inject(CommonService);
  private readonly apiUrl = `${this.environment.majesticWarhorseApi}ai-learning`;

  private post<T>(path: string, body: object): Observable<T> {
    return this.http.post<IAiResponse<T>>(`${this.apiUrl}/${path}`, body).pipe(
      map((res) => res.data),
      catchError(this.commonService.handleError)
    );
  }

  private get<T>(path: string, params: Record<string, string>): Observable<T> {
    return this.http.get<IAiResponse<T>>(`${this.apiUrl}/${path}`, { params }).pipe(
      map((res) => res.data),
      catchError(this.commonService.handleError)
    );
  }

  tutor(courseId: string, question: string, fileId: string | null): Observable<IAiGroundedAnswer> {
    return this.post('tutor', { course_id: courseId, question, file_id: fileId });
  }

  summary(courseId: string, fileId: string | null): Observable<IAiGroundedAnswer> {
    return this.post('summary', { course_id: courseId, file_id: fileId });
  }

  quiz(courseId: string, fileId: string | null, count: number): Observable<IAiQuiz> {
    return this.post('quiz', { course_id: courseId, file_id: fileId, count });
  }

  saveQuiz(
    courseId: string,
    questions: IAiQuizQuestion[]
  ): Observable<{ bankId: string; title: string; saved: number }> {
    return this.post('quiz/save', { course_id: courseId, questions });
  }

  flashcards(courseId: string, fileId: string | null, count: number): Observable<IAiFlashcards> {
    return this.post('flashcards', { course_id: courseId, file_id: fileId, count });
  }

  explain(attemptId: string, questionId: string): Observable<IAiGroundedAnswer> {
    return this.post('explain', { attempt_id: attemptId, question_id: questionId });
  }

  teachBack(
    courseId: string,
    fileId: string | null,
    topic: string,
    explanation: string
  ): Observable<IAiTeachBack> {
    return this.post('teach-back', { course_id: courseId, file_id: fileId, topic, explanation });
  }

  insights(courseId: string, withAi: boolean): Observable<IAiLearnerInsights> {
    return this.get('insights', { course_id: courseId, ai: withAi ? '1' : '0' });
  }

  revisionPlan(
    courseId: string,
    days: number,
    minutesPerDay: number,
    withAi: boolean
  ): Observable<IAiRevisionPlan> {
    return this.post('revision-plan', {
      course_id: courseId,
      days,
      minutes_per_day: minutesPerDay,
      ai: withAi,
    });
  }

  instructorInsights(courseId: string, withAi: boolean): Observable<IAiInstructorInsights> {
    return this.get('instructor-insights', { course_id: courseId, ai: withAi ? '1' : '0' });
  }

  reportFeedback(input: IAiFeedbackInput): Observable<IAiFeedbackReport> {
    return this.post('feedback', {
      course_id: input.courseId,
      feature: input.feature,
      reason: input.reason,
      comment: input.comment ?? null,
      response_excerpt: input.responseExcerpt ?? null,
    });
  }

  listFeedback(courseId: string): Observable<IAiFeedbackReport[]> {
    return this.get('feedback', { course_id: courseId });
  }
}
