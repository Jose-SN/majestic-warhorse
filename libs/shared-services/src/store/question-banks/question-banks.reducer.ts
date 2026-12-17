import { createReducer, on } from '@ngrx/store';
import { QuestionBanksActions } from './question-banks.actions';
import { initialQuestionBanksState } from './question-banks.state';

export const questionBanksReducer = createReducer(
  initialQuestionBanksState,

  on(QuestionBanksActions.load, (state) => ({ ...state, loading: true, error: null })),
  on(QuestionBanksActions.loadSuccess, (state, { banks }) => ({
    ...state,
    banks,
    loading: false,
    error: null,
  })),
  on(QuestionBanksActions.loadFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(QuestionBanksActions.create, QuestionBanksActions.addItem, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(QuestionBanksActions.createSuccess, (state, { bank }) => ({
    ...state,
    banks: [bank, ...state.banks],
    saving: false,
  })),
  on(QuestionBanksActions.removeSuccess, (state, { id }) => ({
    ...state,
    banks: state.banks.filter((b) => b.id !== id),
  })),
  on(QuestionBanksActions.addItemSuccess, (state) => ({ ...state, saving: false })),

  on(
    QuestionBanksActions.createFailure,
    QuestionBanksActions.addItemFailure,
    QuestionBanksActions.removeFailure,
    QuestionBanksActions.detailFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
