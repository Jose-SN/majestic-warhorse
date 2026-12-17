import { LearningHistoryActions } from './learning-history.actions';
import { learningHistoryReducer } from './learning-history.reducer';
import { initialLearningHistoryState } from './learning-history.state';
import {
  ILearningHistory,
  IOrgOverview,
  ITeacherRoster,
} from '@web-app/services/api-service/learning-history-api.service';

describe('learningHistoryReducer', () => {
  const history = {
    courses: [],
    assessments: [],
    certificates: [],
    timeline: [],
  } as unknown as ILearningHistory;

  it('clears another student’s history when a new student loads', () => {
    let state = learningHistoryReducer(
      initialLearningHistoryState,
      LearningHistoryActions.load({ userId: 's1' })
    );
    state = learningHistoryReducer(
      state,
      LearningHistoryActions.loadSuccess({ userId: 's1', history })
    );

    state = learningHistoryReducer(state, LearningHistoryActions.load({ userId: 's2' }));

    expect(state.history).toBeNull();
    expect(state.userId).toBe('s2');
  });

  it('ignores a late response for a student no longer shown', () => {
    let state = learningHistoryReducer(
      initialLearningHistoryState,
      LearningHistoryActions.load({ userId: 's2' })
    );
    state = learningHistoryReducer(
      state,
      LearningHistoryActions.loadSuccess({ userId: 's1', history })
    );

    expect(state.history).toBeNull();
    expect(state.loading).toBe(true);
  });

  it('keeps the roster keyed by teacher', () => {
    const roster = { teacherId: 't1', students: [], stats: {} } as unknown as ITeacherRoster;
    let state = learningHistoryReducer(
      initialLearningHistoryState,
      LearningHistoryActions.loadRoster({ teacherId: 't1' })
    );
    state = learningHistoryReducer(state, LearningHistoryActions.loadRosterSuccess({ roster }));
    expect(state.roster).toBe(roster);

    state = learningHistoryReducer(state, LearningHistoryActions.loadRoster({ teacherId: 't2' }));
    expect(state.roster).toBeNull();
  });

  it('stores the organization overview and keeps it while reloading', () => {
    const overview = {
      organizationId: 'org1',
      teachers: [],
      students: [],
      stats: {},
    } as unknown as IOrgOverview;
    let state = learningHistoryReducer(
      initialLearningHistoryState,
      LearningHistoryActions.loadOrgOverview()
    );
    expect(state.orgOverviewLoading).toBe(true);

    state = learningHistoryReducer(
      state,
      LearningHistoryActions.loadOrgOverviewSuccess({ overview })
    );
    expect(state.orgOverview).toBe(overview);
    expect(state.orgOverviewLoading).toBe(false);

    state = learningHistoryReducer(state, LearningHistoryActions.loadOrgOverview());
    expect(state.orgOverview).toBe(overview);

    state = learningHistoryReducer(
      state,
      LearningHistoryActions.loadOrgOverviewFailure({ error: 'Forbidden' })
    );
    expect(state.orgOverviewError).toBe('Forbidden');
    expect(state.orgOverviewLoading).toBe(false);
  });
});
