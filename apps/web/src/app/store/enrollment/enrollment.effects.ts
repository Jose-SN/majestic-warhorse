import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { EnrollmentApiService } from '@web-app/services/api-service/enrollment-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { EnrollmentActions } from './enrollment.actions';

@Injectable()
export class EnrollmentEffects {
  private readonly actions$ = inject(Actions);
  private readonly enrollmentApi = inject(EnrollmentApiService);

  loadMyEnrollments$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.loadMyEnrollments),
      switchMap(({ userId }) =>
        this.enrollmentApi.getMyEnrollments(userId).pipe(
          map((enrollments) => EnrollmentActions.loadMyEnrollmentsSuccess({ enrollments })),
          catchError((error) =>
            of(EnrollmentActions.loadMyEnrollmentsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  checkAccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.checkAccess),
      switchMap(({ userId, courseId }) =>
        this.enrollmentApi.checkAccess(userId, courseId).pipe(
          map((access) => EnrollmentActions.checkAccessSuccess({ access })),
          catchError((error) =>
            of(EnrollmentActions.checkAccessFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  enroll$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.enroll),
      exhaustMap(({ userId, courseId, organizationId }) =>
        this.enrollmentApi.enroll(userId, courseId, organizationId).pipe(
          map((enrollment) => EnrollmentActions.enrollSuccess({ enrollment })),
          catchError((error) =>
            of(EnrollmentActions.enrollFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  purchase$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.purchase),
      exhaustMap(({ userId, courseId, paymentReference, organizationId }) =>
        this.enrollmentApi.purchase(userId, courseId, paymentReference, organizationId).pipe(
          map((enrollment) => EnrollmentActions.purchaseSuccess({ enrollment })),
          catchError((error) =>
            of(EnrollmentActions.purchaseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  bulkEnroll$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.bulkEnroll),
      exhaustMap(({ courseId, userIds, organizationId }) =>
        this.enrollmentApi.bulkEnroll(courseId, userIds, organizationId).pipe(
          map((result) => EnrollmentActions.bulkEnrollSuccess({ result })),
          catchError((error) =>
            of(EnrollmentActions.bulkEnrollFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  unenroll$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EnrollmentActions.unenroll),
      exhaustMap(({ userId, courseId }) =>
        this.enrollmentApi.unenroll(userId, courseId).pipe(
          map(() => EnrollmentActions.unenrollSuccess({ courseId })),
          catchError((error) =>
            of(EnrollmentActions.unenrollFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
