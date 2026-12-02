import { IQuestion } from 'src/app/pages/questionnaire/model/question.model';

export const QUESTIONNAIRE_FEATURE_KEY = 'questionnaire';

export interface QuestionnaireState {
  questions: IQuestion[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialQuestionnaireState: QuestionnaireState = {
  questions: [],
  loading: false,
  saving: false,
  error: null,
};
