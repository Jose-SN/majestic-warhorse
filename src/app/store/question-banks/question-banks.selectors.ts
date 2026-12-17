import { createFeatureSelector, createSelector } from '@ngrx/store';
import { QUESTION_BANKS_FEATURE_KEY, QuestionBanksState } from './question-banks.state';

export const selectQuestionBanksState =
  createFeatureSelector<QuestionBanksState>(QUESTION_BANKS_FEATURE_KEY);

export const selectQuestionBanks = createSelector(
  selectQuestionBanksState,
  (state) => state.banks
);

export const selectQuestionBanksSaving = createSelector(
  selectQuestionBanksState,
  (state) => state.saving
);
