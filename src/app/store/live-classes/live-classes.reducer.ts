import { createReducer, on } from '@ngrx/store';
import { SessionActions } from '../session/session.actions';
import { LiveClassesActions } from './live-classes.actions';
import { initialLiveClassesState } from './live-classes.state';

export const liveClassesReducer = createReducer(
  initialLiveClassesState,

  on(
    LiveClassesActions.loadUpcoming,
    LiveClassesActions.loadByCourse,
    LiveClassesActions.loadManaged,
    LiveClassesActions.loadReplays,
    LiveClassesActions.schedule,
    LiveClassesActions.setStatus,
    LiveClassesActions.join,
    LiveClassesActions.leave,
    (state) => ({ ...state, busy: true, error: null })
  ),
  // The next user must not see this user's badge count.
  on(SessionActions.clear, () => initialLiveClassesState),
  on(LiveClassesActions.loadUpcomingSuccess, (state, { classes }) => ({
    ...state,
    busy: false,
    upcoming: classes,
  })),
  on(
    LiveClassesActions.loadByCourseSuccess,
    LiveClassesActions.loadManagedSuccess,
    LiveClassesActions.loadReplaysSuccess,
    LiveClassesActions.scheduleSuccess,
    LiveClassesActions.setStatusSuccess,
    LiveClassesActions.joinSuccess,
    LiveClassesActions.leaveSuccess,
    (state) => ({ ...state, busy: false })
  ),
  on(
    LiveClassesActions.loadUpcomingFailure,
    LiveClassesActions.loadByCourseFailure,
    LiveClassesActions.loadManagedFailure,
    LiveClassesActions.loadReplaysFailure,
    LiveClassesActions.scheduleFailure,
    LiveClassesActions.setStatusFailure,
    LiveClassesActions.joinFailure,
    LiveClassesActions.leaveFailure,
    (state, { error }) => ({ ...state, busy: false, error })
  )
);
