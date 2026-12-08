import { createReducer, on } from '@ngrx/store';
import { rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { TeachersActions } from './teachers.actions';
import { initialTeachersState } from './teachers.state';

export const teachersReducer = createReducer(
  initialTeachersState,

  on(TeachersActions.loadTeachers, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(TeachersActions.loadTeachersSuccess, (state, { response }) => ({
    ...state,
    teachers: rosterRowsFrom(response),
    loading: false,
    error: null,
  })),
  on(TeachersActions.loadTeachersFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(TeachersActions.saveTeacher, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(TeachersActions.saveTeacherSuccess, (state) => ({
    ...state,
    saving: false,
    error: null,
  })),
  on(TeachersActions.saveTeacherFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  })),

  on(TeachersActions.approveTeacher, TeachersActions.approveTeachersBulk, (state) => ({
    ...state,
    approving: true,
    error: null,
  })),
  on(TeachersActions.approveTeacherSuccess, TeachersActions.approveTeachersBulkSuccess, (state) => ({
    ...state,
    approving: false,
    error: null,
  })),
  on(
    TeachersActions.approveTeacherFailure,
    TeachersActions.approveTeachersBulkFailure,
    (state, { error }) => ({
      ...state,
      approving: false,
      error,
    })
  )
);
