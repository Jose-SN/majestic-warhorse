import { createReducer, on } from '@ngrx/store';
import { TeacherStudentMapActions } from './teacher-student-map.actions';
import { initialTeacherStudentMapState } from './teacher-student-map.state';

export const teacherStudentMapReducer = createReducer(
  initialTeacherStudentMapState,

  on(TeacherStudentMapActions.loadRelationships, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(TeacherStudentMapActions.loadRelationshipsSuccess, (state, { relationships }) => ({
    ...state,
    relationships,
    loaded: true,
    loading: false,
    error: null,
  })),
  on(TeacherStudentMapActions.loadRelationshipsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  on(TeacherStudentMapActions.invalidate, (state) => ({
    ...state,
    loaded: false,
  }))
);
