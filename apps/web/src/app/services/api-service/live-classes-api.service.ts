import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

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
  courseTitle?: string | null;
  courseCategory?: string | null;
  /** Present only on the join response: how to connect to the classroom. */
  grant?: IJoinGrant;
}

/** A class in the instructor/org-wide list (`GET live-classes/managed`). */
export type IManagedLiveClass = ILiveClass;

/** A watchable recording (`GET live-classes/replays`). */
export interface ILiveClassReplay {
  id: string;
  liveClassId: string;
  title: string;
  courseId: string;
  courseTitle: string | null;
  courseCategory: string | null;
  hostId: string | null;
  scheduledStart: string;
  url: string;
}

/** Per-learner attendance for one class (managers only). */
export interface ILiveClassAttendance {
  userId: string;
  sessions: number;
  totalSeconds: number;
  firstJoinedAt: string;
  lastLeftAt: string | null;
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

// -- engagement (resources, polls, recordings, moderation) -----------------

export type ResourceKind = 'link' | 'file' | 'recording';

export interface ILiveClassResource {
  id: string;
  liveClassId: string;
  title: string;
  url: string;
  kind: ResourceKind;
  createdBy?: string | null;
  createdAt: string;
}

export type PollStatus = 'open' | 'closed';

export interface ILiveClassPollOption {
  id: string;
  text: string;
  position: number;
  votes?: number;
}

export interface ILiveClassPoll {
  id: string;
  liveClassId: string;
  question: string;
  status: PollStatus;
  allowMultiple: boolean;
  createdBy?: string | null;
  createdAt: string;
  closedAt?: string | null;
  options: ILiveClassPollOption[];
  totalVotes?: number;
  myVotes?: string[];
}

export type RecordingStatus = 'recording' | 'available' | 'failed' | 'deleted';

export interface ILiveClassRecording {
  id: string;
  liveClassId: string;
  provider: string;
  status: RecordingStatus;
  url?: string | null;
  consentObtained: boolean;
  retentionUntil?: string | null;
  createdAt: string;
}

export type ModerationAction = 'mute' | 'allow' | 'remove';

/**
 * HTTP client for the live-class backend. Called only by LiveClassesEffects
 * (component → facade → store → effect → api). Bearer token and x-app-id are
 * injected globally by HeaderInterceptors.
 */
@Injectable({ providedIn: 'root' })
export class LiveClassesApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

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

  /** Every class the caller manages (org admin: the org; instructor: own classes/courses). */
  getManaged(): Observable<IManagedLiveClass[]> {
    return this.http
      .get<ILiveClassResponse<IManagedLiveClass[]>>(`${this.apiUrl}live-classes/managed`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  /** Recordings the current user may watch. */
  getReplays(): Observable<ILiveClassReplay[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClassReplay[]>>(`${this.apiUrl}live-classes/replays`)
      .pipe(map((res) => res.data ?? []), catchError(this.commonService.handleError));
  }

  /** Per-learner attendance summary for a class (managers only). */
  getAttendance(id: string): Observable<ILiveClassAttendance[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClassAttendance[]>>(`${this.apiUrl}live-classes/${id}/attendance`)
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

  // -- resources -----------------------------------------------------------

  listResources(id: string): Observable<ILiveClassResource[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClassResource[]>>(`${this.apiUrl}live-classes/${id}/resources`)
      .pipe(map((res) => res.data ?? []), catchError(this.commonService.handleError));
  }

  addResource(
    id: string,
    body: { title: string; url: string; kind?: ResourceKind }
  ): Observable<ILiveClassResource> {
    return this.http
      .post<ILiveClassResponse<ILiveClassResource>>(`${this.apiUrl}live-classes/${id}/resources`, body)
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  deleteResource(resourceId: string): Observable<string> {
    return this.http
      .delete<ILiveClassResponse<{ id: string }>>(`${this.apiUrl}live-classes/resources/${resourceId}`)
      .pipe(map((res) => res.data?.id ?? resourceId), catchError(this.commonService.handleError));
  }

  // -- polls ---------------------------------------------------------------

  listPolls(id: string): Observable<ILiveClassPoll[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClassPoll[]>>(`${this.apiUrl}live-classes/${id}/polls`)
      .pipe(map((res) => res.data ?? []), catchError(this.commonService.handleError));
  }

  createPoll(
    id: string,
    body: { question: string; options: string[]; allowMultiple?: boolean }
  ): Observable<ILiveClassPoll> {
    return this.http
      .post<ILiveClassResponse<ILiveClassPoll>>(`${this.apiUrl}live-classes/${id}/polls`, {
        question: body.question,
        options: body.options,
        allow_multiple: body.allowMultiple ?? false,
      })
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  setPollStatus(pollId: string, status: PollStatus): Observable<ILiveClassPoll> {
    return this.http
      .post<ILiveClassResponse<ILiveClassPoll>>(`${this.apiUrl}live-classes/polls/${pollId}/status`, {
        status,
      })
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  votePoll(pollId: string, optionIds: string[]): Observable<ILiveClassPoll> {
    return this.http
      .post<ILiveClassResponse<ILiveClassPoll>>(`${this.apiUrl}live-classes/polls/${pollId}/vote`, {
        option_ids: optionIds,
      })
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  // -- recordings ----------------------------------------------------------

  listRecordings(id: string): Observable<ILiveClassRecording[]> {
    return this.http
      .get<ILiveClassResponse<ILiveClassRecording[]>>(`${this.apiUrl}live-classes/${id}/recordings`)
      .pipe(map((res) => res.data ?? []), catchError(this.commonService.handleError));
  }

  startRecording(
    id: string,
    body: { consentObtained: boolean; retentionDays?: number | null }
  ): Observable<ILiveClassRecording> {
    return this.http
      .post<ILiveClassResponse<ILiveClassRecording>>(`${this.apiUrl}live-classes/${id}/recordings`, {
        consent_obtained: body.consentObtained,
        retention_days: body.retentionDays ?? null,
      })
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  attachRecording(recordingId: string, url: string): Observable<ILiveClassRecording> {
    return this.http
      .post<ILiveClassResponse<ILiveClassRecording>>(
        `${this.apiUrl}live-classes/recordings/${recordingId}/attach`,
        { url }
      )
      .pipe(map((res) => res.data), catchError(this.commonService.handleError));
  }

  deleteRecording(recordingId: string): Observable<string> {
    return this.http
      .delete<ILiveClassResponse<{ id: string }>>(
        `${this.apiUrl}live-classes/recordings/${recordingId}`
      )
      .pipe(map((res) => res.data?.id ?? recordingId), catchError(this.commonService.handleError));
  }

  // -- moderation ----------------------------------------------------------

  moderate(id: string, participantIdentity: string, action: ModerationAction): Observable<void> {
    return this.http
      .post<ILiveClassResponse<void>>(`${this.apiUrl}live-classes/${id}/moderate`, {
        participant_identity: participantIdentity,
        action,
      })
      .pipe(map(() => void 0), catchError(this.commonService.handleError));
  }
}
