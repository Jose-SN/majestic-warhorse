import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface IAnnouncement {
  id: string;
  courseId: string;
  createdBy: string;
  title: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
}

interface IAnnouncementResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for course announcements. Called only by AnnouncementsEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class AnnouncementsApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  getByCourse(courseId: string): Observable<IAnnouncement[]> {
    return this.http
      .get<IAnnouncementResponse<IAnnouncement[]>>(
        `${this.apiUrl}announcements?course_id=${courseId}`
      )
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  create(payload: {
    courseId: string;
    createdBy: string;
    title: string;
    body: string;
  }): Observable<IAnnouncement> {
    return this.http
      .post<IAnnouncementResponse<IAnnouncement>>(`${this.apiUrl}announcements`, {
        course_id: payload.courseId,
        created_by: payload.createdBy,
        title: payload.title,
        body: payload.body,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  remove(id: string): Observable<{ success: boolean }> {
    return this.http
      .delete<{ success: boolean }>(`${this.apiUrl}announcements/${id}`)
      .pipe(catchError(this.commonService.handleError));
  }
}
