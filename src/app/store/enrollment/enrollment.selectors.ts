import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ENROLLMENT_FEATURE_KEY, EnrollmentState } from './enrollment.state';

export const selectEnrollmentState =
  createFeatureSelector<EnrollmentState>(ENROLLMENT_FEATURE_KEY);

export const selectMyEnrollments = createSelector(
  selectEnrollmentState,
  (state) => state.enrollments
);

export const selectEnrolledCourseIds = createSelector(selectMyEnrollments, (enrollments) =>
  enrollments.map((e) => e.course_id)
);

export const selectEnrollmentLoading = createSelector(
  selectEnrollmentState,
  (state) => state.loading
);

export const selectEnrollmentSaving = createSelector(
  selectEnrollmentState,
  (state) => state.saving
);

export const selectEnrollmentError = createSelector(
  selectEnrollmentState,
  (state) => state.error
);
