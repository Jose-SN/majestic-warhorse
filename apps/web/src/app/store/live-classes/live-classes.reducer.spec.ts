import { ILiveClass } from '@web-app/services/api-service/live-classes-api.service';
import { SessionActions } from '../session/session.actions';
import { LiveClassesActions } from './live-classes.actions';
import { liveClassesReducer } from './live-classes.reducer';
import { initialLiveClassesState } from './live-classes.state';

describe('liveClassesReducer upcoming list', () => {
  const classes = [{ id: 'a' }, { id: 'b' }] as unknown as ILiveClass[];

  it('starts as never loaded', () => {
    expect(initialLiveClassesState.upcoming).toBeNull();
  });

  it('keeps the loaded upcoming classes', () => {
    const state = liveClassesReducer(
      initialLiveClassesState,
      LiveClassesActions.loadUpcomingSuccess({ classes })
    );

    expect(state.upcoming).toEqual(classes);
    expect(state.busy).toBe(false);
  });

  it('forgets the list when the session is cleared', () => {
    const loaded = liveClassesReducer(
      initialLiveClassesState,
      LiveClassesActions.loadUpcomingSuccess({ classes })
    );

    expect(liveClassesReducer(loaded, SessionActions.clear()).upcoming).toBeNull();
  });

  it('leaves the list alone on other successes', () => {
    const loaded = liveClassesReducer(
      initialLiveClassesState,
      LiveClassesActions.loadUpcomingSuccess({ classes })
    );
    const state = liveClassesReducer(
      loaded,
      LiveClassesActions.loadManagedSuccess({ classes: [] })
    );

    expect(state.upcoming).toEqual(classes);
  });
});

describe('liveClassesReducer replays', () => {
  it('is busy while replays load and settles on success or failure', () => {
    const loading = liveClassesReducer(initialLiveClassesState, LiveClassesActions.loadReplays());
    expect(loading.busy).toBe(true);
    expect(
      liveClassesReducer(loading, LiveClassesActions.loadReplaysSuccess({ replays: [] })).busy
    ).toBe(false);
    const failed = liveClassesReducer(
      loading,
      LiveClassesActions.loadReplaysFailure({ error: 'nope' })
    );
    expect(failed).toEqual(expect.objectContaining({ busy: false, error: 'nope' }));
  });
});
