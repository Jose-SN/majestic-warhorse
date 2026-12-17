import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, map, Observable } from 'rxjs';
import { CourseApiResponse } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

/** `active` means the teacher approved the link. */
export type TeacherLinkStatus = 'pending' | 'active' | 'rejected' | 'suspended' | 'deleted';

export interface ConnectionPerson {
  user_id: string;
  first_name?: string;
  last_name?: string;
  profile_image?: string;
}

/** A personal teacher-student link plus the person on the other side. */
export interface ConnectionLink {
  id: string;
  teacher_id: string;
  student_id: string;
  status: TeacherLinkStatus;
  requested_by: string | null;
  created_at: string;
  updated_at: string;
  person: ConnectionPerson;
}

export interface Connections {
  /** Teachers I asked or study with. */
  teachers: ConnectionLink[];
  /** Students who asked me or study with me. */
  students: ConnectionLink[];
}

export interface DiscoverableTeacher {
  teacher_id: string;
  course_count: number;
  first_name?: string;
  last_name?: string;
  profile_image?: string;
}

/** Whose join code it is, for the /join/:code page. */
export interface JoinCodeOwner {
  teacher_id: string;
  first_name?: string;
  last_name?: string;
  profile_image?: string;
}

export interface TeacherLinkTarget {
  teacherId?: string;
  joinCode?: string;
}

@Injectable({ providedIn: 'root' })
export class TeacherLinksApiService {
  private readonly environment = injectEnvironment();
  private readonly http = inject(HttpClient);
  private readonly commonService = inject(CommonService);
  private readonly base = `${this.environment.majesticWarhorseApi}teacher-students`;

  getConnections(): Observable<Connections> {
    return this.http.get<CourseApiResponse<Connections>>(`${this.base}/connections`).pipe(
      map((res) => ({
        teachers: res.data?.teachers ?? [],
        students: res.data?.students ?? [],
      })),
      catchError(this.commonService.handleError)
    );
  }

  discoverTeachers(query: string): Observable<DiscoverableTeacher[]> {
    let params = new HttpParams();
    const q = query.trim();
    if (q) params = params.set('q', q);
    return this.http
      .get<CourseApiResponse<DiscoverableTeacher[]>>(`${this.base}/discover`, { params })
      .pipe(
        map((res) => (Array.isArray(res.data) ? res.data : [])),
        catchError(this.commonService.handleError)
      );
  }

  /** Ask a teacher (by id or join code) to accept me as a student. Starts pending. */
  requestLink(target: TeacherLinkTarget): Observable<{ created: boolean }> {
    const body = {
      ...(target.teacherId ? { teacher_id: target.teacherId } : {}),
      ...(target.joinCode ? { join_code: target.joinCode } : {}),
    };
    return this.http
      .post<CourseApiResponse<unknown>>(`${this.base}/request`, body, { observe: 'response' })
      .pipe(
        // 201 = new request, 200 = one already existed.
        map((res) => ({ created: res.status === 201 })),
        catchError(this.commonService.handleError)
      );
  }

  approve(linkId: string): Observable<void> {
    return this.http
      .put<
        CourseApiResponse<unknown>
      >(`${this.base}/requests/${encodeURIComponent(linkId)}/approve`, {})
      .pipe(
        map(() => undefined),
        catchError(this.commonService.handleError)
      );
  }

  reject(linkId: string): Observable<void> {
    return this.http
      .put<
        CourseApiResponse<unknown>
      >(`${this.base}/requests/${encodeURIComponent(linkId)}/reject`, {})
      .pipe(
        map(() => undefined),
        catchError(this.commonService.handleError)
      );
  }

  /** Cancel my request, leave a teacher, or remove a student. */
  removeLink(linkId: string): Observable<void> {
    return this.http
      .delete<CourseApiResponse<unknown>>(`${this.base}/delete/${encodeURIComponent(linkId)}`)
      .pipe(
        map(() => undefined),
        catchError(this.commonService.handleError)
      );
  }

  getJoinCode(): Observable<string> {
    return this.http.get<CourseApiResponse<{ code: string }>>(`${this.base}/join-code`).pipe(
      map((res) => res.data?.code ?? ''),
      catchError(this.commonService.handleError)
    );
  }

  rotateJoinCode(): Observable<string> {
    return this.http
      .post<CourseApiResponse<{ code: string }>>(`${this.base}/join-code/rotate`, {})
      .pipe(
        map((res) => res.data?.code ?? ''),
        catchError(this.commonService.handleError)
      );
  }

  resolveJoinCode(code: string): Observable<JoinCodeOwner> {
    return this.http
      .get<CourseApiResponse<JoinCodeOwner>>(`${this.base}/join/${encodeURIComponent(code)}`)
      .pipe(
        map((res) => {
          if (!res.data) throw new Error('That join code was not found');
          return res.data;
        }),
        catchError(this.commonService.handleError)
      );
  }
}
