import { createReducer, on } from '@ngrx/store';
import { AssessmentsActions } from './assessments.actions';
import { initialAssessmentsState } from './assessments.state';

export const assessmentsReducer = createReducer(
  initialAssessmentsState,

  on(AssessmentsActions.loadByCourse, AssessmentsActions.loadMyAttempts, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(AssessmentsActions.loadByCourseSuccess, (state, { assessments }) => ({
    ...state,
    assessments,
    loading: false,
    error: null,
  })),
  on(AssessmentsActions.loadMyAttemptsSuccess, (state, { attempts }) => ({
    ...state,
    attempts,
    loading: false,
    error: null,
  })),
  on(
    AssessmentsActions.loadByCourseFailure,
    AssessmentsActions.loadMyAttemptsFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(
    AssessmentsActions.create,
    AssessmentsActions.update,
    AssessmentsActions.remove,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(AssessmentsActions.createSuccess, (state, { assessment }) => ({
    ...state,
    assessments: [assessment, ...state.assessments],
    saving: false,
  })),
  on(AssessmentsActions.updateSuccess, (state, { assessment }) => ({
    ...state,
    assessments: state.assessments.map((a) => (a.id === assessment.id ? assessment : a)),
    saving: false,
  })),
  on(AssessmentsActions.removeSuccess, (state, { id }) => ({
    ...state,
    assessments: state.assessments.filter((a) => a.id !== id),
    saving: false,
  })),
  on(
    AssessmentsActions.createFailure,
    AssessmentsActions.updateFailure,
    AssessmentsActions.removeFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
