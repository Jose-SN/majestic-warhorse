import { ActionReducerMap, MetaReducer } from '@ngrx/store';
import { iamReducer } from './iam/iam.reducer';
import { IamState } from './iam/iam.state';
import { sessionReducer } from './session/session.reducer';
import { SessionState } from './session/session.state';
import { sessionPersistenceMetaReducer } from './session/session.persistence';

/**
 * Root store. Only the `session` slice is persisted (hydrated from and mirrored
 * to sessionStorage / localStorage by sessionPersistenceMetaReducer); the rest
 * of the store stays in-memory.
 */
export interface AppState {
  iam: IamState;
  session: SessionState;
}

export const reducers: ActionReducerMap<AppState> = {
  iam: iamReducer,
  session: sessionReducer,
};

export const metaReducers: MetaReducer<AppState>[] = [sessionPersistenceMetaReducer];
