import { createFeatureSelector, createSelector } from '@ngrx/store';
import { USER_ROLE_FEATURE_KEY, UserRoleState } from './user-role.state';

export const selectUserRoleState = createFeatureSelector<UserRoleState>(USER_ROLE_FEATURE_KEY);

export const selectUserRoleOverview = createSelector(
  selectUserRoleState,
  (state) => state.overview
);
export const selectUserRolePermissions = createSelector(
  selectUserRoleState,
  (state) => state.permissions
);
export const selectMyLearningContext = createSelector(
  selectUserRoleState,
  (state) => state.myContext
);
export const selectUserRoleError = createSelector(selectUserRoleState, (state) => state.error);
