import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  IBulkEnrollResult,
  IEnrollment,
  IEnrollmentAccess,
} from '@web-app/services/api-service/enrollment-api.service';
import { EnrollmentActions } from './enrollment.actions';
import {
  selectEnrolledCourseIds,
  selectEnrollmentError,
  selectEnrollmentLoading,
  selectEnrollmentSaving,
  selectMyEnrollments,
} from './enrollment.selectors';

/** Entry point for the enrollment slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class EnrollmentFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly enrollments$ = this.store.select(selectMyEnrollments);
  readonly enrolledCourseIds$ = this.store.select(selectEnrolledCourseIds);
  readonly loading$ = this.store.select(selectEnrollmentLoading);
  readonly saving$ = this.store.select(selectEnrollmentSaving);
  readonly error$ = this.store.select(selectEnrollmentError);

  /** Dispatch a load of the current user's enrollments into the store. */
  loadMyEnrollments(userId: string): void {
    this.store.dispatch(EnrollmentActions.loadMyEnrollments({ userId }));
  }

  /** One-shot: enrolment + computed access for one course. */
  checkAccess(userId: string, courseId: string): Observable<IEnrollmentAccess> {
    return runAction(
      this.store,
      this.actions$,
      EnrollmentActions.checkAccess({ userId, courseId }),
      EnrollmentActions.checkAccessSuccess.type,
      EnrollmentActions.checkAccessFailure.type,
      (action) => action['access'] as IEnrollmentAccess
    );
  }

  /** One-shot: enrol in a free course. */
  enroll(userId: string, courseId: string, organizationId?: string): Observable<IEnrollment> {
    return runAction(
      this.store,
      this.actions$,
      EnrollmentActions.enroll({ userId, courseId, organizationId }),
      EnrollmentActions.enrollSuccess.type,
      EnrollmentActions.enrollFailure.type,
      (action) => action['enrollment'] as IEnrollment
    );
  }

  /** One-shot: purchase + enrol in a paid course. */
  purchase(
    userId: string,
    courseId: string,
    paymentReference?: string,
    organizationId?: string
  ): Observable<IEnrollment> {
    return runAction(
      this.store,
      this.actions$,
      EnrollmentActions.purchase({ userId, courseId, paymentReference, organizationId }),
      EnrollmentActions.purchaseSuccess.type,
      EnrollmentActions.purchaseFailure.type,
      (action) => action['enrollment'] as IEnrollment
    );
  }

  /** One-shot: enrol a group of students into a course (instructor/admin). */
  bulkEnroll(
    courseId: string,
    userIds: string[],
    organizationId?: string
  ): Observable<IBulkEnrollResult> {
    return runAction(
      this.store,
      this.actions$,
      EnrollmentActions.bulkEnroll({ courseId, userIds, organizationId }),
      EnrollmentActions.bulkEnrollSuccess.type,
      EnrollmentActions.bulkEnrollFailure.type,
      (action) => action['result'] as IBulkEnrollResult
    );
  }

  /** One-shot: unenroll from a course. */
  unenroll(userId: string, courseId: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      EnrollmentActions.unenroll({ userId, courseId }),
      EnrollmentActions.unenrollSuccess.type,
      EnrollmentActions.unenrollFailure.type,
      (action) => action['courseId'] as string
    );
  }
}
