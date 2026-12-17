import { createReducer, on } from '@ngrx/store';
import { UserRoleActions } from './user-role.actions';
import { initialUserRoleState } from './user-role.state';

export const userRoleReducer = createReducer(
  initialUserRoleState,

  on(
    UserRoleActions.loadOverview,
    UserRoleActions.loadPermissions,
    UserRoleActions.loadMyContext,
    (state) => ({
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
  on(UserRoleActions.loadMyContextSuccess, (state, { context }) => ({
    ...state,
    myContext: context,
    permissions: context.permissions,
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
    UserRoleActions.loadMyContextFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(UserRoleActions.becomeTeacher, (state) => ({ ...state, saving: true, error: null })),
  on(UserRoleActions.becomeTeacherSuccess, (state) => ({ ...state, saving: false, error: null })),

  on(UserRoleActions.becomeTeacherFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  })),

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
