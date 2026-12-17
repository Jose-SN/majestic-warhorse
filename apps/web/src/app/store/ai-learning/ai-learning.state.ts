import { IAiFeedbackReport } from '@web-app/services/api-service/ai-learning-api.service';

export const AI_LEARNING_FEATURE_KEY = 'aiLearning';

/**
 * AI responses are one-shot and stay local to the component that asked for
 * them; the store keeps shared data (instructor report lists) and the last error.
 */
export interface AiLearningState {
  reportsByCourse: Record<string, IAiFeedbackReport[]>;
  error: string | null;
}

export const initialAiLearningState: AiLearningState = {
  reportsByCourse: {},
  error: null,
};
