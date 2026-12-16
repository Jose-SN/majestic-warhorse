import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { UserOrganizationEntry } from 'src/app/models/organization-picker.model';
import { SessionActions } from './session.actions';
import { SessionState } from './session.state';
import * as S from './session.selectors';

/**
 * Read/write the session slice. Synchronous getters (via selectSignal) replace
 * the old `sessionStorage.getItem(...)` reads; the setters dispatch Patch/Clear,
 * and `session.persistence.ts` mirrors changes back to storage.
 */
@Injectable({ providedIn: 'root' })
export class SessionFacade {
  private readonly store = inject(Store);

  // Reactive signals (use in templates via the signal, or call for a sync read).
  readonly authToken = this.store.selectSignal(S.selectAuthToken);
  readonly isAuthenticated = this.store.selectSignal(S.selectIsAuthenticated);
  readonly authProvider = this.store.selectSignal(S.selectAuthProvider);
  readonly loginDetails = this.store.selectSignal(S.selectLoginDetails);
  readonly loginType = this.store.selectSignal(S.selectLoginType);
  readonly userRoles = this.store.selectSignal(S.selectUserRoles);
  readonly userPermissions = this.store.selectSignal(S.selectUserPermissions);
  readonly organizationId = this.store.selectSignal(S.selectOrganizationId);
  readonly organizationName = this.store.selectSignal(S.selectOrganizationName);
  readonly activeOrganizationName = this.store.selectSignal(S.selectActiveOrganizationName);
  readonly contextMode = this.store.selectSignal(S.selectContextMode);
  readonly contextRoleCodes = this.store.selectSignal(S.selectContextRoleCodes);
  readonly needsOrgPicker = this.store.selectSignal(S.selectNeedsOrgPicker);
  readonly pendingUserOrganizations = this.store.selectSignal(S.selectPendingUserOrganizations);
  readonly pendingRoleIntent = this.store.selectSignal(S.selectPendingRoleIntent);
  readonly pendingOrganizationId = this.store.selectSignal(S.selectPendingOrganizationId);
  readonly socialProvider = this.store.selectSignal(S.selectSocialProvider);
  readonly socialAuthMode = this.store.selectSignal(S.selectSocialAuthMode);
  readonly pendingSocialLoginType = this.store.selectSignal(S.selectPendingSocialLoginType);
  readonly pendingSocialAuthMode = this.store.selectSignal(S.selectPendingSocialAuthMode);
  readonly pendingJoinCode = this.store.selectSignal(S.selectPendingJoinCode);
  readonly sidebarCollapsed = this.store.selectSignal(S.selectSidebarCollapsed);

  // ── Synchronous reads (replace sessionStorage.getItem) ──
  get token(): string | null {
    return this.authToken();
  }
  get organizationIdValue(): string {
    return this.organizationId() ?? '';
  }
  get loginDetailsValue(): UserModel | null {
    return this.loginDetails();
  }
  get userRolesValue(): unknown[] {
    return this.userRoles();
  }

  /** True when the server granted this capability in the current context. */
  hasCapability(code: string): boolean {
    return this.userPermissions().includes(code);
  }

  // ── Writes ──
  /** Merge a partial set of session values. */
  patch(values: Partial<SessionState>): void {
    this.store.dispatch(SessionActions.patch({ values }));
  }

  setAuthToken(token: string | null): void {
    this.patch({ authToken: token });
  }

  setLoginDetails(user: UserModel | null): void {
    this.patch({ loginDetails: user });
  }

  setOrganization(id: string | null, name?: string | null): void {
    this.patch({
      organizationId: id,
      ...(name !== undefined ? { organizationName: name } : {}),
    });
  }

  setUserRoles(roles: unknown[]): void {
    this.patch({ userRoles: roles });
  }

  setNeedsOrgPicker(value: boolean): void {
    this.patch({ needsOrgPicker: value });
  }

  setPendingUserOrganizations(orgs: UserOrganizationEntry[]): void {
    this.patch({ pendingUserOrganizations: orgs });
  }

  setPendingJoinCode(code: string | null): void {
    this.patch({ pendingJoinCode: code });
  }

  setSidebarCollapsed(value: boolean): void {
    this.patch({ sidebarCollapsed: value });
  }

  /** Clear the whole session (logout). */
  clear(): void {
    this.store.dispatch(SessionActions.clear());
  }
}
