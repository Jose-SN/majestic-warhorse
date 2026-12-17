import { createFeatureSelector, createSelector } from '@ngrx/store';
import { SESSION_FEATURE_KEY, SessionState } from './session.state';

export const selectSessionState = createFeatureSelector<SessionState>(SESSION_FEATURE_KEY);

const field = <K extends keyof SessionState>(key: K) =>
  createSelector(selectSessionState, (s): SessionState[K] => s[key]);

export const selectAuthToken = field('authToken');
export const selectIsAuthenticated = field('isAuthenticated');
export const selectAuthProvider = field('authProvider');
export const selectLoginDetails = field('loginDetails');
export const selectLoginType = field('loginType');
export const selectUserRoles = field('userRoles');
export const selectUserPermissions = field('userPermissions');
export const selectOrganizationId = field('organizationId');
export const selectOrganizationName = field('organizationName');
export const selectActiveOrganizationName = field('activeOrganizationName');
export const selectContextMode = field('contextMode');
export const selectContextRoleCodes = field('contextRoleCodes');
export const selectNeedsOrgPicker = field('needsOrgPicker');
export const selectPendingUserOrganizations = field('pendingUserOrganizations');
export const selectPendingRoleIntent = field('pendingRoleIntent');
export const selectPendingOrganizationId = field('pendingOrganizationId');
export const selectSocialProvider = field('socialProvider');
export const selectSocialAuthMode = field('socialAuthMode');
export const selectPendingSocialLoginType = field('pendingSocialLoginType');
export const selectPendingSocialAuthMode = field('pendingSocialAuthMode');
export const selectPendingJoinCode = field('pendingJoinCode');
export const selectSidebarCollapsed = field('sidebarCollapsed');
