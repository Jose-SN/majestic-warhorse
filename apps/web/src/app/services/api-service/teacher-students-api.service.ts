import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { injectEnvironment } from '@shared-services';

/** HTTP calls for `teacher-students/*` (organization roster assignments). */
@Injectable({ providedIn: 'root' })
export class TeacherStudentsApiService {
  private readonly environment = injectEnvironment();
  private readonly http = inject(HttpClient);
  private readonly commonService = inject(CommonService);
  private readonly apiUrl = this.environment.majesticWarhorseApi;

  assignTeachers(body: unknown): Observable<any> {
    return this.post('assign-teachers', body);
  }

  unassignTeachers(body: unknown): Observable<any> {
    return this.post('unassign-teachers', body);
  }

  assignStudents(body: unknown): Observable<any> {
    return this.post('assign-students', body);
  }

  unassignStudents(body: unknown): Observable<any> {
    return this.post('unassign-students', body);
  }

  getTeachersOfStudent(studentId: string, organizationId: string): Observable<any> {
    return this.get(`student/${studentId}/teachers${this.orgQuery(organizationId)}`);
  }

  getStudentsOfTeacher(teacherId: string, organizationId: string): Observable<any> {
    return this.get(`teacher/${teacherId}/students${this.orgQuery(organizationId)}`);
  }

  getAllRelationships(): Observable<any> {
    return this.get('get');
  }

  private orgQuery(organizationId: string): string {
    return organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : '';
  }

  private post(path: string, body: unknown): Observable<any> {
    return this.http
      .post<any>(`${this.apiUrl}teacher-students/${path}`, body)
      .pipe(catchError(this.commonService.handleError));
  }

  private get(path: string): Observable<any> {
    return this.http
      .get<any>(`${this.apiUrl}teacher-students/${path}`)
      .pipe(catchError(this.commonService.handleError));
  }
}
