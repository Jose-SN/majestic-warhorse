import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TEACHER_LINKS_FEATURE_KEY, TeacherLinksState } from './teacher-links.state';

export const selectTeacherLinksState =
  createFeatureSelector<TeacherLinksState>(TEACHER_LINKS_FEATURE_KEY);

export const selectMyTeachers = createSelector(selectTeacherLinksState, (s) => s.teachers);
export const selectMyStudents = createSelector(selectTeacherLinksState, (s) => s.students);

/** Teachers who approved me. Only these open their private courses. */
export const selectApprovedTeachers = createSelector(selectMyTeachers, (teachers) =>
  teachers.filter((l) => l.status === 'active')
);
export const selectPendingTeacherRequests = createSelector(selectMyTeachers, (teachers) =>
  teachers.filter((l) => l.status === 'pending')
);

/** Students waiting for my answer. */
export const selectStudentRequests = createSelector(selectMyStudents, (students) =>
  students.filter((l) => l.status === 'pending')
);
export const selectApprovedStudents = createSelector(selectMyStudents, (students) =>
  students.filter((l) => l.status === 'active')
);

export const selectDiscoverableTeachers = createSelector(
  selectTeacherLinksState,
  (s) => s.discoverable
);
export const selectJoinCode = createSelector(selectTeacherLinksState, (s) => s.joinCode);
export const selectTeacherLinksLoaded = createSelector(selectTeacherLinksState, (s) => s.loaded);
export const selectTeacherLinksLoading = createSelector(selectTeacherLinksState, (s) => s.loading);
export const selectTeacherLinksDiscovering = createSelector(
  selectTeacherLinksState,
  (s) => s.discovering
);
export const selectTeacherLinksSubmitting = createSelector(
  selectTeacherLinksState,
  (s) => s.submitting
);
export const selectTeacherLinksError = createSelector(selectTeacherLinksState, (s) => s.error);
