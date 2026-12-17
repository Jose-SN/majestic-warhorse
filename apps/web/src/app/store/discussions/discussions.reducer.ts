import { createReducer, on } from '@ngrx/store';
import { DiscussionsActions } from './discussions.actions';
import { initialDiscussionsState } from './discussions.state';

export const discussionsReducer = createReducer(
  initialDiscussionsState,

  on(DiscussionsActions.loadDiscussions, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(DiscussionsActions.loadDiscussionsSuccess, (state, { discussions }) => ({
    ...state,
    discussions,
    loading: false,
    error: null,
  })),
  on(DiscussionsActions.loadDiscussionsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(DiscussionsActions.saveDiscussion, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(DiscussionsActions.saveDiscussionSuccess, (state) => ({
    ...state,
    saving: false,
    error: null,
  })),
  on(DiscussionsActions.saveDiscussionFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  }))
);
