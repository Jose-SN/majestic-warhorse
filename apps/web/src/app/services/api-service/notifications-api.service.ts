import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

export interface INotification {
  id: string;
  userId: string;
  organizationId?: string | null;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  readAt?: string | null;
  createdAt?: string;
}

interface INotifResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * HTTP client for notifications. Called only by NotificationsEffects
 * (component → facade → store → effect → api).
 */
@Injectable({ providedIn: 'root' })
export class NotificationsApiService {
  private readonly environment = injectEnvironment();
  private readonly apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  list(userId: string, unreadOnly = false): Observable<INotification[]> {
    const params = `user_id=${encodeURIComponent(userId)}${unreadOnly ? '&unread_only=true' : ''}`;
    return this.http
      .get<INotifResponse<INotification[]>>(`${this.apiUrl}notifications?${params}`)
      .pipe(
        map((res) => res.data ?? []),
        catchError(this.commonService.handleError)
      );
  }

  unreadCount(userId: string): Observable<number> {
    return this.http
      .get<INotifResponse<{ count: number }>>(
        `${this.apiUrl}notifications/unread-count?user_id=${encodeURIComponent(userId)}`
      )
      .pipe(
        map((res) => res.data?.count ?? 0),
        catchError(this.commonService.handleError)
      );
  }

  markRead(id: string, userId: string): Observable<INotification> {
    return this.http
      .post<INotifResponse<INotification>>(`${this.apiUrl}notifications/${id}/read`, {
        user_id: userId,
      })
      .pipe(
        map((res) => res.data),
        catchError(this.commonService.handleError)
      );
  }

  markAllRead(userId: string): Observable<number> {
    return this.http
      .post<INotifResponse<{ updated: number }>>(`${this.apiUrl}notifications/read-all`, {
        user_id: userId,
      })
      .pipe(
        map((res) => res.data?.updated ?? 0),
        catchError(this.commonService.handleError)
      );
  }
}
