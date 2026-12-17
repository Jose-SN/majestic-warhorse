import { createReducer, on } from '@ngrx/store';
import { rosterRowsFrom } from '@web-app/store/shared/roster.util';
import { StudentsActions } from './students.actions';
import { initialStudentsState } from './students.state';

export const studentsReducer = createReducer(
  initialStudentsState,

  on(StudentsActions.loadStudents, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(StudentsActions.loadStudentsSuccess, (state, { key, response }) => ({
    ...state,
    rowsByKey: { ...state.rowsByKey, [key]: rosterRowsFrom(response) },
    loadedKeys: state.loadedKeys.includes(key) ? state.loadedKeys : [...state.loadedKeys, key],
    loading: false,
    error: null,
  })),
  on(StudentsActions.loadStudentsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(StudentsActions.saveStudent, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  // A new student changes the roster: drop the loaded marks so the next read re-fetches.
  on(StudentsActions.saveStudentSuccess, (state) => ({
    ...state,
    loadedKeys: [],
    saving: false,
    error: null,
  })),
  on(StudentsActions.saveStudentFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  })),

  on(StudentsActions.approveStudent, StudentsActions.approveStudentsBulk, (state) => ({
    ...state,
    approving: true,
    error: null,
  })),
  // Approval moves rows between statuses, so every cached set is now stale.
  on(StudentsActions.approveStudentSuccess, StudentsActions.approveStudentsBulkSuccess, (state) => ({
    ...state,
    loadedKeys: [],
    approving: false,
    error: null,
  })),
  on(
    StudentsActions.approveStudentFailure,
    StudentsActions.approveStudentsBulkFailure,
    (state, { error }) => ({
      ...state,
      approving: false,
      error,
    })
  )
);
