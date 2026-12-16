import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { UserOrganizationEntry } from 'src/app/models/organization-picker.model';

export const SESSION_FEATURE_KEY = 'session';

/** Where the signed-in user is acting: inside an organization, or on their own. */
export type ContextMode = 'organization' | 'personal';

/**
 * Session state — the values previously scattered across sessionStorage /
 * localStorage. The store is the source of truth; `session.persistence.ts`
 * hydrates this slice on bootstrap and mirrors every change back to storage,
 * so the token survives a page reload and code not yet migrated off direct
 * storage access still sees current values.
 *
 * App-context keys (app_id / application / client_id) intentionally stay in
 * the `iam` slice, which already owns them.
 */
export interface SessionState {
  /** Bearer JWT (persisted under both `authToken` and `token` for compatibility). */
  authToken: string | null;
  isAuthenticated: boolean;
  authProvider: string | null;

  loginDetails: UserModel | null;
  loginType: string | null;
  userRoles: unknown[];
  userPermissions: unknown[];

  organizationId: string | null;
  organizationName: string | null;
  activeOrganizationName: string | null;

  /** Learning context the user chose at login; drives the API context headers. Null until chosen. */
  contextMode: ContextMode | null;
  /** Role codes the server reports for the current context (e.g. `teacher`). */
  contextRoleCodes: string[];

  /** OAuth / org-picker handshake (short-lived). */
  needsOrgPicker: boolean;
  pendingUserOrganizations: UserOrganizationEntry[];
  pendingRoleIntent: string | null;
  pendingOrganizationId: string | null;
  socialProvider: string | null;
  socialAuthMode: string | null;

  /** localStorage-backed values. */
  pendingSocialLoginType: string | null;
  pendingSocialAuthMode: string | null;
  /** Teacher join code from a /join/:code link opened before signing in. */
  pendingJoinCode: string | null;
  sidebarCollapsed: boolean;
}

export const initialSessionState: SessionState = {
  authToken: null,
  isAuthenticated: false,
  authProvider: null,
  loginDetails: null,
  loginType: null,
  userRoles: [],
  userPermissions: [],
  organizationId: null,
  organizationName: null,
  activeOrganizationName: null,
  contextMode: null,
  contextRoleCodes: [],
  needsOrgPicker: false,
  pendingUserOrganizations: [],
  pendingRoleIntent: null,
  pendingOrganizationId: null,
  socialProvider: null,
  socialAuthMode: null,
  pendingSocialLoginType: null,
  pendingSocialAuthMode: null,
  pendingJoinCode: null,
  sidebarCollapsed: false,
};
