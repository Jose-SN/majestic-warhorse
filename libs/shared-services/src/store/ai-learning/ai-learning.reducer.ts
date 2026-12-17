import { createReducer, on } from '@ngrx/store';
import { AiLearningActions } from './ai-learning.actions';
import { initialAiLearningState } from './ai-learning.state';

export const aiLearningReducer = createReducer(
  initialAiLearningState,

  on(AiLearningActions.loadReportsSuccess, (state, { courseId, reports }) => ({
    ...state,
    reportsByCourse: { ...state.reportsByCourse, [courseId]: reports },
    error: null,
  })),

  on(
    AiLearningActions.askTutorFailure,
    AiLearningActions.summarizeFailure,
    AiLearningActions.generateQuizFailure,
    AiLearningActions.saveQuizFailure,
    AiLearningActions.generateFlashcardsFailure,
    AiLearningActions.explainAnswerFailure,
    AiLearningActions.teachBackFailure,
    AiLearningActions.loadInsightsFailure,
    AiLearningActions.buildRevisionPlanFailure,
    AiLearningActions.loadInstructorInsightsFailure,
    AiLearningActions.reportResponseFailure,
    AiLearningActions.loadReportsFailure,
    (state, { error }) => ({ ...state, error })
  )
);
