import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, lastValueFrom, map, Observable } from 'rxjs';
import { ICourseStatus, handleHttpError } from '@shared-services';
import { ICourseList, IcourseListResponse } from '@shared-services';
import { injectEnvironment } from '@shared-services';

export interface CourseListParams {
  populateChapters?: boolean;
  populateFiles?: boolean;
  createdBy?: string;
  organization_id?: string;
  /** Filter by visibility: `public` or `private` */
  access?: 'public' | 'private';
  /** Filter by lifecycle: `draft`, `published`, or `archived` */
  status?: 'draft' | 'published' | 'archived';
}

export interface CourseStatusListParams {
  organization_id?: string;
  course_id?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CoursesApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient
  ) {}

  private buildCourseParams(params: CourseListParams = {}): HttpParams {
    let httpParams = new HttpParams();
    if (params.populateChapters !== false) {
      httpParams = httpParams.set('populateChapters', 'true');
    }
    if (params.populateFiles !== false) {
      httpParams = httpParams.set('populateFiles', 'true');
    }
    if (params.createdBy) {
      httpParams = httpParams.set('createdBy', params.createdBy);
    }
    if (params.organization_id) {
      httpParams = httpParams.set('organization_id', params.organization_id);
    }
    if (params.access) {
      httpParams = httpParams.set('access', params.access);
    }
    if (params.status) {
      httpParams = httpParams.set('status', params.status);
    }
    return httpParams;
  }

  getCourses(params: CourseListParams = {}): Observable<ICourseList[]> {
    return this.http
      .get<ICourseList[]>(`${this._apiUrl}course/get`, {
        params: this.buildCourseParams(params),
      })
      .pipe(
        map((res) => (Array.isArray(res) ? res : (res as any)?.data ?? [])),
        catchError(handleHttpError)
      );
  }

  getStudentCourses(studentId: string, organizationId: string): Observable<ICourseList[]> {
    const query = organizationId
      ? `?organization_id=${encodeURIComponent(organizationId)}`
      : '';
    return this.http
      .get<ICourseList[]>(`${this._apiUrl}course/student/${studentId}${query}`)
      .pipe(
        map((res) => (Array.isArray(res) ? res : (res as any)?.data ?? [])),
        catchError(handleHttpError)
      );
  }

  geAllDetailsCourseList() {
    return this.getCourses();
  }

  saveCourseDetails(courseUploadPayload: any) {
    return this.http
      .post<any>(`${this._apiUrl}course/save`, courseUploadPayload)
      .pipe(catchError(handleHttpError));
  }

  updateCourseDetails(courseUploadPayload: any) {
    return this.http
      .put<any>(`${this._apiUrl}course/update`, courseUploadPayload)
      .pipe(catchError(handleHttpError));
  }

  deleteCourse(courseId: string) {
    return this.http
      .delete<any>(`${this._apiUrl}course/delete/${encodeURIComponent(courseId)}`)
      .pipe(catchError(handleHttpError));
  }

  /** Publish / unpublish / archive a course (lifecycle status, not progress). */
  setCourseLifecycle(payload: { id: string; status: 'draft' | 'published' | 'archived' }) {
    return this.http
      .put<any>(`${this._apiUrl}course/status`, payload)
      .pipe(catchError(handleHttpError));
  }

  fetchUploadedCourses(params: CourseListParams = {}) {
    return lastValueFrom(this.getCourses(params));
  }

  saveCourseStatus(courseUploadPayload: any) {
    return this.http
      .post<ICourseStatus>(`${this._apiUrl}status/save`, courseUploadPayload)
      .pipe(catchError(handleHttpError));
  }

  updateCourseStatus(courseUploadPayload: any) {
    return this.http
      .put<ICourseStatus>(`${this._apiUrl}status/update`, courseUploadPayload)
      .pipe(catchError(handleHttpError));
  }

  getCourseStatusList(params: CourseStatusListParams = {}) {
    let httpParams = new HttpParams();
    if (params.organization_id) {
      httpParams = httpParams.set('organization_id', params.organization_id);
    }
    if (params.course_id) {
      httpParams = httpParams.set('course_id', params.course_id);
    }

    return lastValueFrom(
      this.http
        .get<ICourseStatus[]>(`${this._apiUrl}status/get`, { params: httpParams })
        .pipe(
          map((res) => (Array.isArray(res) ? res : (res as any)?.data ?? [])),
          catchError(handleHttpError)
        )
    );
  }
}
