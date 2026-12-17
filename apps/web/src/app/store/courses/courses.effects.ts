import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, from, map, of, switchMap } from 'rxjs';
import { CoursesApiService } from '@web-app/services/api-service/courses-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { CoursesActions } from './courses.actions';

@Injectable()
export class CoursesEffects {
  private readonly actions$ = inject(Actions);
  private readonly coursesApi = inject(CoursesApiService);

  loadCourses$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.loadCourses),
      switchMap(({ params }) =>
        this.coursesApi.getCourses(params).pipe(
          map((courses) => CoursesActions.loadCoursesSuccess({ courses })),
          catchError((error) => of(CoursesActions.loadCoursesFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  loadStudentCourses$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.loadStudentCourses),
      switchMap(({ studentId, organizationId }) =>
        this.coursesApi.getStudentCourses(studentId, organizationId).pipe(
          map((courses) => CoursesActions.loadStudentCoursesSuccess({ courses })),
          catchError((error) =>
            of(CoursesActions.loadStudentCoursesFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.saveCourse),
      exhaustMap(({ payload }) =>
        this.coursesApi.saveCourseDetails(payload).pipe(
          map((course) => CoursesActions.saveCourseSuccess({ course })),
          catchError((error) => of(CoursesActions.saveCourseFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  updateCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.updateCourse),
      exhaustMap(({ payload }) =>
        this.coursesApi.updateCourseDetails(payload).pipe(
          map((course) => CoursesActions.updateCourseSuccess({ course })),
          catchError((error) =>
            of(CoursesActions.updateCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  setCourseLifecycle$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.setCourseLifecycle),
      exhaustMap(({ payload }) =>
        this.coursesApi.setCourseLifecycle(payload).pipe(
          map((response) => CoursesActions.setCourseLifecycleSuccess({ course: response?.data ?? response })),
          catchError((error) =>
            of(CoursesActions.setCourseLifecycleFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.deleteCourse),
      exhaustMap(({ courseId }) =>
        this.coursesApi.deleteCourse(courseId).pipe(
          map((response) => CoursesActions.deleteCourseSuccess({ response })),
          catchError((error) =>
            of(CoursesActions.deleteCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveCourseStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.saveCourseStatus),
      exhaustMap(({ payload }) =>
        this.coursesApi.saveCourseStatus(payload).pipe(
          map((status) => CoursesActions.saveCourseStatusSuccess({ status })),
          catchError((error) =>
            of(CoursesActions.saveCourseStatusFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  updateCourseStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.updateCourseStatus),
      exhaustMap(({ payload }) =>
        this.coursesApi.updateCourseStatus(payload).pipe(
          map((status) => CoursesActions.updateCourseStatusSuccess({ status })),
          catchError((error) =>
            of(CoursesActions.updateCourseStatusFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadCourseStatusList$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CoursesActions.loadCourseStatusList),
      switchMap(({ params }) =>
        from(this.coursesApi.getCourseStatusList(params)).pipe(
          map((statuses) => CoursesActions.loadCourseStatusListSuccess({ statuses })),
          catchError((error) =>
            of(CoursesActions.loadCourseStatusListFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
