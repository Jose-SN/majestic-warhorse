import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { environment } from 'src/environments/environment';

export type LiveClassStatus = 'scheduled' | 'live' | 'ended' | 'canceled';

/**
 * How the client should connect when joining. `url` means open `joinUrl` (demo /
 * Jitsi); `livekit` means connect to `serverUrl` with `token` (the in-app
 * classroom). Returned only on the join response.
 */
export interface IJoinGrant {
  mode: 'url' | 'livekit';
  provider: string;
  role: 'host' | 'participant';
  joinUrl?: string | null;
  serverUrl?: string;
  token?: string;
  room?: string;
}

export interface ILiveClass {
  id: string;
  courseId: string;
  organizationId?: string | null;
  title: string;
  description?: string | null;
  scheduledStart: string;
  scheduledEnd?: string | null;
  status: LiveClassStatus;
  provider: string;
  joinUrl?: string | null;
  hostUrl?: string | null;
  recordingUrl?: string | null;
  createdBy?: string | null;
  /** Present only on the join response: how to connect to the classroom. */
  grant?: IJoinGrant;
}

export interface ILiveClassInput {
  courseId: string;
  title: string;
  description?: string | null;
  scheduledStart: string;
  scheduledEnd?: string | null;
  organizationId?: string;
}

interface ILiveClassResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for the live-class backend. Called only by LiveClassesEffects
 * (component → facade → store → effect → api). Bearer token and x-app-id are
 * injected globally by HeaderInterceptors.
 */
@Injectable({ providedIn: 'root' })
export class LiveClassesApiService {
  private readonly apiUrl: string = environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /** Upcoming/live classes for the current user (the calendar). */
  getUpcoming(userId: string): Observable<ILiveClass[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClass[]>>(
        `${this.apiUrl}live-classes/upcoming?user_id=${encodeURIComponent(userId)}`
      )
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  /** All classes for a course (instructor view). */
  getByCourse(courseId: string): Observable<ILiveClass[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClass[]>>(`${this.apiUrl}live-classes/course/${courseId}`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  /** Schedule a class. */
  schedule(input: ILiveClassInput): Observable<ILiveClass> {
    return this.http
      .post<ILiveClassResponse<ILiveClass>>(`${this.apiUrl}live-classes`, {
        course_id: input.courseId,
        title: input.title,
        description: input.description,
        scheduled_start: input.scheduledStart,
        scheduled_end: input.scheduledEnd,
        organization_id: input.organizationId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Set lifecycle status (e.g. cancel). */
  setStatus(id: string, status: LiveClassStatus): Observable<ILiveClass> {
    return this.http
      .post<ILiveClassResponse<ILiveClass>>(`${this.apiUrl}live-classes/${id}/status`, { status })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Authorize + record a join; returns the class with its join URL. */
  join(id: string): Observable<ILiveClass> {
    return this.http
      .post<ILiveClassResponse<ILiveClass>>(`${this.apiUrl}live-classes/${id}/join`, {})
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  /** Record a leave. */
  leave(id: string): Observable<void> {
    return this.http
      .post<ILiveClassResponse<void>>(`${this.apiUrl}live-classes/${id}/leave`, {})
      .pipe(
        map(() => void 0),
        catchError(this.commonService.handleError)
      );
  }
}
