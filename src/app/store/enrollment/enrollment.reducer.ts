import { createReducer, on } from '@ngrx/store';
import { EnrollmentActions } from './enrollment.actions';
import { initialEnrollmentState } from './enrollment.state';

export const enrollmentReducer = createReducer(
  initialEnrollmentState,

  on(EnrollmentActions.loadMyEnrollments, EnrollmentActions.checkAccess, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(EnrollmentActions.loadMyEnrollmentsSuccess, (state, { enrollments }) => ({
    ...state,
    enrollments,
    loading: false,
    error: null,
  })),
  on(EnrollmentActions.checkAccessSuccess, (state) => ({
    ...state,
    loading: false,
    error: null,
  })),
  on(
    EnrollmentActions.loadMyEnrollmentsFailure,
    EnrollmentActions.checkAccessFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(EnrollmentActions.enroll, EnrollmentActions.purchase, EnrollmentActions.unenroll, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(
    EnrollmentActions.enrollSuccess,
    EnrollmentActions.purchaseSuccess,
    (state, { enrollment }) => ({
      ...state,
      enrollments: [
        ...state.enrollments.filter((e) => e.course_id !== enrollment.course_id),
        enrollment,
      ],
      saving: false,
      error: null,
    })
  ),
  on(EnrollmentActions.unenrollSuccess, (state, { courseId }) => ({
    ...state,
    enrollments: state.enrollments.filter((e) => e.course_id !== courseId),
    saving: false,
    error: null,
  })),
  on(
    EnrollmentActions.enrollFailure,
    EnrollmentActions.purchaseFailure,
    EnrollmentActions.unenrollFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
