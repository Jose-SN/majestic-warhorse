import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AI_LEARNING_FEATURE_KEY, AiLearningState } from './ai-learning.state';

export const selectAiLearningState =
  createFeatureSelector<AiLearningState>(AI_LEARNING_FEATURE_KEY);

export const selectAiReportsByCourse = (courseId: string) =>
  createSelector(selectAiLearningState, (state) => state.reportsByCourse[courseId] ?? []);
