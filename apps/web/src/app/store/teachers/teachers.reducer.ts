import { createReducer, on } from '@ngrx/store';
import { rosterRowsFrom } from '@web-app/store/shared/roster.util';
import { TeachersActions } from './teachers.actions';
import { initialTeachersState } from './teachers.state';

export const teachersReducer = createReducer(
  initialTeachersState,

  on(TeachersActions.loadTeachers, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(TeachersActions.loadTeachersSuccess, (state, { key, response }) => ({
    ...state,
    rowsByKey: { ...state.rowsByKey, [key]: rosterRowsFrom(response) },
    loadedKeys: state.loadedKeys.includes(key) ? state.loadedKeys : [...state.loadedKeys, key],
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
  // A new teacher changes the roster: drop the loaded marks so the next read re-fetches.
  on(TeachersActions.saveTeacherSuccess, (state) => ({
    ...state,
    loadedKeys: [],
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
  // Approval moves rows between statuses, so every cached set is now stale.
  on(TeachersActions.approveTeacherSuccess, TeachersActions.approveTeachersBulkSuccess, (state) => ({
    ...state,
    loadedKeys: [],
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
