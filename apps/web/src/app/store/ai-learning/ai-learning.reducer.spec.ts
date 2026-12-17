import { aiLearningReducer } from './ai-learning.reducer';
import { AiLearningActions } from './ai-learning.actions';
import { initialAiLearningState } from './ai-learning.state';

describe('aiLearningReducer', () => {
  it('stores reports per course', () => {
    const report = {
      id: 'r1',
      feature: 'tutor' as const,
      reason: 'incorrect' as const,
      status: 'open',
      createdAt: '2026-12-08',
    };
    const state = aiLearningReducer(
      initialAiLearningState,
      AiLearningActions.loadReportsSuccess({ courseId: 'c1', reports: [report] })
    );
    expect(state.reportsByCourse['c1']).toEqual([report]);
    expect(state.error).toBeNull();
  });

  it('records the last failure message', () => {
    const state = aiLearningReducer(
      initialAiLearningState,
      AiLearningActions.askTutorFailure({ error: 'AI assistance is temporarily unavailable.' })
    );
    expect(state.error).toBe('AI assistance is temporarily unavailable.');
  });
});
