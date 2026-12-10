import { createReducer, on } from '@ngrx/store';
import { LearningHistoryActions } from './learning-history.actions';
import { initialLearningHistoryState } from './learning-history.state';

export const learningHistoryReducer = createReducer(
  initialLearningHistoryState,

  on(LearningHistoryActions.load, (state) => ({ ...state, loading: true, error: null })),
  on(LearningHistoryActions.loadSuccess, (state, { history }) => ({
    ...state,
    history,
    loading: false,
    error: null,
  })),
  on(LearningHistoryActions.loadFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  }))
);
