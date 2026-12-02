import { createReducer, on } from '@ngrx/store';
import { rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { StudentsActions } from './students.actions';
import { initialStudentsState } from './students.state';

export const studentsReducer = createReducer(
  initialStudentsState,

  on(StudentsActions.loadStudents, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(StudentsActions.loadStudentsSuccess, (state, { response }) => ({
    ...state,
    students: rosterRowsFrom(response),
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
  on(StudentsActions.saveStudentSuccess, (state) => ({
    ...state,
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
  on(StudentsActions.approveStudentSuccess, StudentsActions.approveStudentsBulkSuccess, (state) => ({
    ...state,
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
