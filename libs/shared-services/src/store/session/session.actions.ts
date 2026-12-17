import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { SessionState } from './session.state';

export const SessionActions = createActionGroup({
  source: 'Session',
  events: {
    /** Initial load from sessionStorage / localStorage on bootstrap. */
    Hydrate: props<{ values: Partial<SessionState> }>(),
    /** Merge a partial set of session values (the common setter). */
    Patch: props<{ values: Partial<SessionState> }>(),
    /** Clear the session on logout (keeps nothing). */
    Clear: emptyProps(),
  },
});
