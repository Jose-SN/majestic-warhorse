import { createFeatureSelector, createSelector } from '@ngrx/store';
import { QUESTIONNAIRE_FEATURE_KEY, QuestionnaireState } from './questionnaire.state';

export const selectQuestionnaireState =
  createFeatureSelector<QuestionnaireState>(QUESTIONNAIRE_FEATURE_KEY);

export const selectQuestions = createSelector(
  selectQuestionnaireState,
  (state) => state.questions
);
export const selectQuestionnaireLoading = createSelector(
  selectQuestionnaireState,
  (state) => state.loading
);
export const selectQuestionnaireError = createSelector(
  selectQuestionnaireState,
  (state) => state.error
);
