import { ILearningHistory } from 'src/app/services/api-service/learning-history-api.service';

export const LEARNING_HISTORY_FEATURE_KEY = 'learningHistory';

export interface LearningHistoryState {
  history: ILearningHistory | null;
  loading: boolean;
  error: string | null;
}

export const initialLearningHistoryState: LearningHistoryState = {
  history: null,
  loading: false,
  error: null,
};
