import { createReducer, on } from '@ngrx/store';
import { LearningHistoryActions } from './learning-history.actions';
import { initialLearningHistoryState } from './learning-history.state';

export const learningHistoryReducer = createReducer(
  initialLearningHistoryState,

  on(LearningHistoryActions.load, (state, { userId }) => ({
    ...state,
    userId,
    history: state.userId === userId ? state.history : null,
    loading: true,
    error: null,
  })),
  on(LearningHistoryActions.loadSuccess, (state, { userId, history }) =>
    state.userId === userId ? { ...state, history, loading: false, error: null } : state
  ),
  on(LearningHistoryActions.loadFailure, (state, { userId, error }) =>
    state.userId === userId ? { ...state, loading: false, error } : state
  ),

  on(LearningHistoryActions.loadRoster, (state, { teacherId }) => ({
    ...state,
    rosterTeacherId: teacherId,
    roster: state.rosterTeacherId === teacherId ? state.roster : null,
    rosterLoading: true,
    rosterError: null,
  })),
  on(LearningHistoryActions.loadRosterSuccess, (state, { roster }) =>
    state.rosterTeacherId === roster.teacherId
      ? { ...state, roster, rosterLoading: false, rosterError: null }
      : state
  ),
  on(LearningHistoryActions.loadRosterFailure, (state, { teacherId, error }) =>
    state.rosterTeacherId === teacherId ? { ...state, rosterLoading: false, rosterError: error } : state
  ),

  on(LearningHistoryActions.loadOrgOverview, (state) => ({
    ...state,
    orgOverviewLoading: true,
    orgOverviewError: null,
  })),
  on(LearningHistoryActions.loadOrgOverviewSuccess, (state, { overview }) => ({
    ...state,
    orgOverview: overview,
    orgOverviewLoading: false,
    orgOverviewError: null,
  })),
  on(LearningHistoryActions.loadOrgOverviewFailure, (state, { error }) => ({
    ...state,
    orgOverviewLoading: false,
    orgOverviewError: error,
  }))
);
