import { IQuestionBank } from '@web-app/services/api-service/question-banks-api.service';

export const QUESTION_BANKS_FEATURE_KEY = 'questionBanks';

export interface QuestionBanksState {
  banks: IQuestionBank[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialQuestionBanksState: QuestionBanksState = {
  banks: [],
  loading: false,
  saving: false,
  error: null,
};
