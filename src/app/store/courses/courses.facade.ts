import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, firstValueFrom } from 'rxjs';
import {
  CourseListParams,
  CourseStatusListParams,
} from 'src/app/services/api-service/courses-api.service';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';
import { runAction } from 'src/app/store/shared/facade-runner';
import { CoursesActions } from './courses.actions';

/**
 * Entry point for the courses slice. Methods mirror the former
 * `CoursesApiService` surface so callers keep the same call shapes while data
 * flows component → facade → store → effect → api.
 */
@Injectable({ providedIn: 'root' })
export class CoursesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getCourses(params: CourseListParams = {}): Observable<ICourseList[]> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.loadCourses({ params }),
      CoursesActions.loadCoursesSuccess.type,
      CoursesActions.loadCoursesFailure.type,
      (action) => (action['courses'] as ICourseList[]) || []
    );
  }

  getStudentCourses(studentId: string, organizationId: string): Observable<ICourseList[]> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.loadStudentCourses({ studentId, organizationId }),
      CoursesActions.loadStudentCoursesSuccess.type,
      CoursesActions.loadStudentCoursesFailure.type,
      (action) => (action['courses'] as ICourseList[]) || []
    );
  }

  geAllDetailsCourseList(): Observable<ICourseList[]> {
    return this.getCourses();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  saveCourseDetails(payload: any): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.saveCourse({ payload }),
      CoursesActions.saveCourseSuccess.type,
      CoursesActions.saveCourseFailure.type,
      (action) => action['course']
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateCourseDetails(payload: any): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.updateCourse({ payload }),
      CoursesActions.updateCourseSuccess.type,
      CoursesActions.updateCourseFailure.type,
      (action) => action['course']
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  deleteCourse(courseId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.deleteCourse({ courseId }),
      CoursesActions.deleteCourseSuccess.type,
      CoursesActions.deleteCourseFailure.type,
      (action) => action['response']
    );
  }

  fetchUploadedCourses(params: CourseListParams = {}): Promise<ICourseList[]> {
    return firstValueFrom(this.getCourses(params));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  saveCourseStatus(payload: any): Observable<ICourseStatus> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.saveCourseStatus({ payload }),
      CoursesActions.saveCourseStatusSuccess.type,
      CoursesActions.saveCourseStatusFailure.type,
      (action) => action['status'] as ICourseStatus
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updateCourseStatus(payload: any): Observable<ICourseStatus> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.updateCourseStatus({ payload }),
      CoursesActions.updateCourseStatusSuccess.type,
      CoursesActions.updateCourseStatusFailure.type,
      (action) => action['status'] as ICourseStatus
    );
  }

  getCourseStatusList(params: CourseStatusListParams = {}): Promise<ICourseStatus[]> {
    return firstValueFrom(
      runAction(
        this.store,
        this.actions$,
        CoursesActions.loadCourseStatusList({ params }),
        CoursesActions.loadCourseStatusListSuccess.type,
        CoursesActions.loadCourseStatusListFailure.type,
        (action) => (action['statuses'] as ICourseStatus[]) || []
      )
    );
  }
}
