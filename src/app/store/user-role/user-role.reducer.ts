import { createReducer, on } from '@ngrx/store';
import { UserRoleActions } from './user-role.actions';
import { initialUserRoleState } from './user-role.state';

export const userRoleReducer = createReducer(
  initialUserRoleState,

  on(UserRoleActions.loadOverview, UserRoleActions.loadPermissions, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(UserRoleActions.loadOverviewSuccess, (state, { overview }) => ({
    ...state,
    overview,
    loading: false,
    error: null,
  })),
  on(UserRoleActions.loadPermissionsSuccess, (state, { permissions }) => ({
    ...state,
    permissions,
    loading: false,
    error: null,
  })),
  on(
    UserRoleActions.loadOverviewFailure,
    UserRoleActions.loadPermissionsFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(UserRoleActions.saveRole, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(UserRoleActions.saveRoleSuccess, (state) => ({
    ...state,
    saving: false,
    error: null,
  })),
  on(UserRoleActions.saveRoleFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  }))
);
