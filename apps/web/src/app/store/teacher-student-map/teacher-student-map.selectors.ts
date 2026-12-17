import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TEACHER_STUDENT_MAP_FEATURE_KEY, TeacherStudentMapState } from './teacher-student-map.state';

export const selectTeacherStudentMapState =
  createFeatureSelector<TeacherStudentMapState>(TEACHER_STUDENT_MAP_FEATURE_KEY);

export const selectTeacherStudentRelationships = createSelector(
  selectTeacherStudentMapState,
  (state) => state.relationships
);

export const selectTeacherStudentMapLoaded = createSelector(
  selectTeacherStudentMapState,
  (state) => state.loaded
);
