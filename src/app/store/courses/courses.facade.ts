import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, firstValueFrom, take } from 'rxjs';
import {
  CourseListParams,
  CourseStatusListParams,
} from 'src/app/services/api-service/courses-api.service';
import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';
import { runAction } from 'src/app/store/shared/facade-runner';
import { CoursesActions } from './courses.actions';
import {
  selectCourses,
  selectCourseStatusList,
  selectCourseStatusLoaded,
  selectLoadingCourses,
} from './courses.selectors';

/**
 * Entry point for the courses slice. Methods mirror the former
 * `CoursesApiService` surface so callers keep the same call shapes while data
 * flows component → facade → store → effect → api.
 */
@Injectable({ providedIn: 'root' })
export class CoursesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);
  /** In-flight guard so concurrent status-list callers share one request. */
  private statusListPromise: Promise<ICourseStatus[]> | null = null;

  /** Synchronous snapshot of a store selector. */
  private snapshot<T>(selector: (state: object) => T): T {
    let value!: T;
    this.store
      .select(selector as never)
      .pipe(take(1))
      .subscribe((v) => (value = v as T));
    return value;
  }

  /** Store-backed streams: read the persisted slice rather than re-fetching. */
  readonly courses$ = this.store.select(selectCourses);
  readonly courseStatusList$ = this.store.select(selectCourseStatusList);
  readonly loadingCourses$ = this.store.select(selectLoadingCourses);

  /**
   * Fire-and-forget loaders for app-load bootstrap. They dispatch the load and
   * return immediately; the result lands in the store via the reducer, and
   * callers read it through `courses$` / `courseStatusList$`.
   */
  loadCourses(params: CourseListParams = {}): void {
    this.store.dispatch(CoursesActions.loadCourses({ params }));
  }

  loadCourseStatusList(params: CourseStatusListParams = {}): void {
    this.store.dispatch(CoursesActions.loadCourseStatusList({ params }));
  }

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

  /** Publish / unpublish / archive a course (lifecycle status). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setCourseLifecycle(payload: { id: string; status: 'draft' | 'published' | 'archived' }): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      CoursesActions.setCourseLifecycle({ payload }),
      CoursesActions.setCourseLifecycleSuccess.type,
      CoursesActions.setCourseLifecycleFailure.type,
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

  /**
   * Course status list, loaded once and kept in the store. Several course pages
   * need it, so after the first load it is served from the store instead of a
   * new `status/get` request; concurrent callers share one in-flight request.
   * Pass `forceReload` after saving/updating a status.
   */
  getCourseStatusList(
    params: CourseStatusListParams = {},
    forceReload = false
  ): Promise<ICourseStatus[]> {
    if (!forceReload && this.snapshot(selectCourseStatusLoaded)) {
      return Promise.resolve(this.snapshot(selectCourseStatusList));
    }
    if (this.statusListPromise) {
      return this.statusListPromise;
    }
    this.statusListPromise = firstValueFrom(
      runAction(
        this.store,
        this.actions$,
        CoursesActions.loadCourseStatusList({ params }),
        CoursesActions.loadCourseStatusListSuccess.type,
        CoursesActions.loadCourseStatusListFailure.type,
        (action) => (action['statuses'] as ICourseStatus[]) || []
      )
    ).finally(() => {
      this.statusListPromise = null;
    });
    return this.statusListPromise;
  }
}
