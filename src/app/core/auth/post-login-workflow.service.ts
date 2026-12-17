import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserRoleOverview } from 'src/app/models/roster.model';
import { isActiveStatus, isPendingStatus, normalizeUserStatus } from 'src/app/models/user-status.model';
import { UserOrganizationEntry } from 'src/app/models/organization-picker.model';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { UserRoleFacade } from 'src/app/store/user-role/user-role.facade';
import { AssignTeacherService } from 'src/app/components/assign-teachers/assign-teacher.service';
import { RosterRegistrationService } from 'src/app/services/api-service/roster-registration.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { mapOrganizationToUserShape, mapUserToLegacy } from 'src/app/shared/utils/user-mapper.util';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { AppDataBootstrapService } from 'src/app/shared/services/app-data-bootstrap.service';

export type LoginType = 'user' | 'organization';
export type RoleIntent = 'teacher' | 'student';

export interface LoginSessionInput {
  jwt: string;
  loginType: LoginType;
  profile: Record<string, unknown>;
  authProvider?: 'password' | 'google';
  roleIntent?: RoleIntent;
}

@Injectable({ providedIn: 'root' })
export class PostLoginWorkflowService {
  constructor(
    private router: Router,
    private commonService: CommonService,
    private iam: IamFacade,
    private userRoleApi: UserRoleFacade,
    private assignTeacherService: AssignTeacherService,
    private rosterRegistration: RosterRegistrationService,
    private brandingService: BrandingService,
    private session: SessionFacade,
    private appDataBootstrap: AppDataBootstrapService
  ) {}

  /** Run the full post-login workflow per UI_WORKFLOW.md Flow 0 + 0b. */
  async completeLogin(input: LoginSessionInput): Promise<void> {
    const { jwt, loginType, profile, authProvider = 'password', roleIntent } = input;

    if (loginType === 'organization') {
      this.persistOrganizationSession(jwt, profile, authProvider);
      // Enter the dashboard immediately. Branding and the user list are not
      // required to render it, so load them in the background — a slow or
      // unanswered request here must not block navigation.
      this.router.navigate(['/dashboard']);
      void this.brandingService.reloadForOrganization();
      void this.iam
        .loadUsers()
        .then((users) => {
          this.commonService.allUsersList = users || [];
        })
        .catch(() => {});
      // Warm courses, status and rosters into the store so the dashboard has
      // data on first login. On a hard refresh AppComponent does this instead.
      this.appDataBootstrap.loadCoreData();
      return;
    }

    const mappedUser = mapUserToLegacy({ ...profile, jwt } as UserModel);
    this.persistUserSession(jwt, mappedUser, authProvider, loginType);

    const organizations = await this.fetchUserOrganizations(
      mappedUser.id,
      mappedUser.email || mappedUser.contact?.email
    );

    // No organization: the user studies public courses on their own, and can
    // become an independent teacher later.
    if (!organizations.length && !mappedUser.organization_id) {
      await this.enterPersonalMode();
      return;
    }

    const organizationId = mappedUser.organization_id || '';
    if (organizationId && mappedUser.id) {
      const overview = await firstValueFrom(
        this.userRoleApi.getOverview(organizationId, mappedUser.id)
      ).catch(() => null);

      const hasTeacherOrStudent = (overview?.roles ?? []).some(
        (role) => role.role_code === 'teacher' || role.role_code === 'student'
      );

      if (hasTeacherOrStudent) {
        const org = organizations.find((entry) => entry.id === organizationId);
        this.session.patch({
          organizationId,
          ...(org?.name ? { activeOrganizationName: org.name } : {}),
          needsOrgPicker: false,
        });
        await this.brandingService.reloadForOrganization();
        const finalOverview = await this.continueWithOrganization(
          mappedUser,
          organizationId
        );
        await this.routeUserByRoles(mappedUser, finalOverview, organizationId);
        return;
      }
    }

    this.session.patch({
      pendingUserOrganizations: organizations,
      needsOrgPicker: true,
      ...(roleIntent ? { pendingRoleIntent: roleIntent } : {}),
    });
    this.router.navigate(['/org-picker']);
  }

  /** Called from org picker after the user selects an organization and role. */
  async selectOrganization(
    organizationId: string,
    options: { skipRouting?: boolean; roleIntent?: RoleIntent } = {}
  ): Promise<void> {
    const user = this.commonService.loginedUserInfo;
    if (!user?.id) {
      throw new Error('User session expired. Please sign in again.');
    }

    user.organization_id = organizationId;
    this.session.patch({ organizationId, loginDetails: user });
    this.commonService.loginedUserInfo = user;
    await this.brandingService.reloadForOrganization();

    const intent =
      options.roleIntent ||
      (this.session.pendingRoleIntent() as RoleIntent | null) ||
      undefined;
    this.session.patch({
      pendingRoleIntent: null,
      pendingOrganizationId: null,
      pendingUserOrganizations: [],
      needsOrgPicker: false,
    });

    await this.syncUserOrganization(user, organizationId);

    const overview = await this.continueWithOrganization(user, organizationId, intent ?? undefined);

    if (options.skipRouting) {
      return;
    }

    await this.routeUserByRoles(user, overview, organizationId);
  }

  private async continueWithOrganization(
    mappedUser: UserModel,
    organizationId: string,
    roleIntent?: RoleIntent
  ): Promise<UserRoleOverview | null> {
    mappedUser.organization_id = organizationId;
    this.session.patch({
      organizationId,
      contextMode: 'organization',
      pendingRoleIntent: null,
      pendingOrganizationId: null,
      pendingUserOrganizations: [],
    });

    this.persistActiveOrganizationName(organizationId);

    const userId = mappedUser.id ?? '';
    let overview = await firstValueFrom(
      this.userRoleApi.getOverview(organizationId, userId)
    ).catch(() => null);

    if (!overview?.roles?.length && roleIntent) {
      await this.registerOnRoster(roleIntent, organizationId, userId, mappedUser);
      overview = await firstValueFrom(
        this.userRoleApi.getOverview(organizationId, userId)
      ).catch(() => null);
      // Roster may not return a role until org approval — keep intended role for limited access
      if (!overview?.roles?.length) {
        mappedUser.role = roleIntent;
        mappedUser.status = 'active';
      }
    }

    this.applyRoleOverview(mappedUser, overview);
    this.session.setLoginDetails(mappedUser);
    this.commonService.loginedUserInfo = mappedUser;

    await this.iam.loadUsers().then((users) => {
      this.commonService.allUsersList = users || [];
    }).catch(() => {});

    // Warm courses and status into the store so the dashboard has data on first
    // login. On a hard refresh AppComponent does this instead.
    this.appDataBootstrap.loadCoreData();

    await this.loadContextPermissions();

    return overview;
  }

  /** Continue without an organization (called from the org picker, or at login with none). */
  async enterPersonalMode(options: { skipRouting?: boolean } = {}): Promise<void> {
    const user = this.commonService.loginedUserInfo;
    if (!user?.id) {
      throw new Error('User session expired. Please sign in again.');
    }

    // Someone who signed up as a teacher and has no organization teaches on their own.
    const wantsToTeach = this.session.pendingRoleIntent() === 'teacher';

    this.session.patch({
      contextMode: 'personal',
      contextRoleCodes: [],
      organizationId: null,
      organizationName: null,
      activeOrganizationName: null,
      userRoles: [],
      pendingUserOrganizations: [],
      pendingRoleIntent: null,
      pendingOrganizationId: null,
      needsOrgPicker: false,
    });
    user.organization_id = undefined;
    this.commonService.loginedUserInfo = user;
    await this.brandingService.reloadForOrganization();

    if (wantsToTeach) {
      // Best effort: they can still become a teacher later from Connections.
      await firstValueFrom(this.userRoleApi.becomeTeacher()).catch(() => undefined);
    }
    await this.refreshContext();

    // Courses and statuses only; the user directory and rosters are organization data.
    this.appDataBootstrap.loadCoreData();

    if (!options.skipRouting) {
      this.router.navigate([this.postLoginTarget()]);
    }
  }

  /**
   * Re-read the server-side context (permissions and role codes). In personal
   * mode the single UI role follows it: teacher once the user has become one,
   * otherwise student. Call after `becomeTeacher`.
   */
  async refreshContext(): Promise<void> {
    await this.loadContextPermissions();
    if (this.session.contextMode() !== 'personal') return;

    const user = this.commonService.loginedUserInfo;
    if (!user) return;
    user.role = this.session.contextRoleCodes().includes('teacher') ? 'teacher' : 'student';
    user.status = 'active';
    this.session.setLoginDetails(user);
    this.commonService.loginedUserInfo = user;
  }

  private async loadContextPermissions(): Promise<void> {
    try {
      const context = await firstValueFrom(this.userRoleApi.myContext());
      this.session.patch({
        userPermissions: context.permissions,
        contextRoleCodes: context.role_codes,
      });
      this.commonService.userPermissions = context.permissions;
    } catch {
      this.session.patch({ userPermissions: [], contextRoleCodes: [] });
      this.commonService.userPermissions = [];
    }
  }

  async hasCourseRoles(organizationId?: string): Promise<boolean> {
    const user = this.commonService.loginedUserInfo;
    const orgId =
      organizationId ||
      this.session.organizationId() ||
      user?.organization_id ||
      '';
    if (!user?.id || !orgId) return false;

    const overview = await firstValueFrom(
      this.userRoleApi.getOverview(orgId, user.id)
    ).catch(() => null);
    return (overview?.roles?.length ?? 0) > 0;
  }

  async continueRoutingForCurrentUser(): Promise<void> {
    const user = this.commonService.loginedUserInfo;
    const organizationId =
      this.session.organizationId() || user?.organization_id || '';
    if (!user?.id || !organizationId) {
      this.router.navigate(['/login']);
      return;
    }

    const overview = await firstValueFrom(
      this.userRoleApi.getOverview(organizationId, user.id)
    ).catch(() => null);
    this.applyRoleOverview(user, overview);
    this.session.setLoginDetails(user);
    this.commonService.loginedUserInfo = user;
    await this.routeUserByRoles(user, overview, organizationId);
  }

  /** Self-join as teacher or student (Flow E / Flow I). */
  async joinOrganization(role: RoleIntent, options: { skipRouting?: boolean } = {}): Promise<void> {
    const user = this.commonService.loginedUserInfo;
    const orgId = this.session.organizationId() || user?.organization_id || '';
    if (!orgId || !user?.id) {
      throw new Error('Missing organization or user context.');
    }
    await this.registerOnRoster(role, orgId, user.id, user);
    const overview = await firstValueFrom(this.userRoleApi.getOverview(orgId, user.id));
    this.applyRoleOverview(user, overview);
    if (!overview?.roles?.length) {
      user.role = role;
      user.status = 'active';
    }
    this.session.setLoginDetails(user);
    this.commonService.loginedUserInfo = user;
    if (options.skipRouting) return;
    await this.routeUserByRoles(user, overview, orgId);
  }

  private async syncUserOrganization(user: UserModel, organizationId: string): Promise<void> {
    user.organization_id = organizationId;
    try {
      await firstValueFrom(
        this.iam.updateUser({
          id: user.id,
          organization_id: organizationId,
        })
      );
    } catch {
      // Local session is still updated even if IAM sync fails.
    }
    this.session.setLoginDetails(user);
    this.commonService.loginedUserInfo = user;
  }

  private persistActiveOrganizationName(organizationId: string): void {
    try {
      const orgs = this.session.pendingUserOrganizations() as Array<{ id: string; name: string }>;
      const match = orgs.find((o) => o.id === organizationId);
      if (match?.name) {
        this.session.patch({ activeOrganizationName: match.name });
        return;
      }
    } catch {
      // ignore
    }
  }

  private resolveStoredOrganizationId(
    user: UserModel,
    organizations: UserOrganizationEntry[]
  ): string {
    const pendingOrg = this.session.pendingOrganizationId();
    if (pendingOrg) return pendingOrg;
    if (user.organization_id) return user.organization_id;
    const sessionOrg = this.session.organizationId();
    if (sessionOrg && organizations.some((o) => o.id === sessionOrg)) {
      return sessionOrg;
    }
    if (organizations.length === 1) {
      return organizations[0].id;
    }
    return '';
  }

  private async fetchUserOrganizations(userId?: string, email?: string): Promise<UserOrganizationEntry[]> {
    try {
      return await firstValueFrom(
        this.iam.loadOrganizationsForUser({ userId, email })
      );
    } catch {
      return [];
    }
  }

  private async registerOnRoster(
    role: RoleIntent,
    organizationId: string,
    userId: string,
    user: UserModel
  ): Promise<void> {
    await this.rosterRegistration.registerOnRoster({
      organizationId,
      role,
      userId,
      email: user.email || user.contact?.email || '',
      firstName: user.firstName || user.first_name || '',
      lastName: user.lastName || user.last_name || '',
      phone: user.phone || user.contact?.phone || '',
      status: 'pending',
    });
  }

  private applyRoleOverview(user: UserModel, overview: UserRoleOverview | null): void {
    const roles = overview?.roles ?? [];
    this.session.setUserRoles(roles);

    const active = roles.filter((r) => isActiveStatus(r.status));
    const pending = roles.filter((r) => isPendingStatus(r.status));
    const suspended = roles.filter((r) => normalizeUserStatus(r.status) === 'suspended');
    const rejected = roles.filter((r) => normalizeUserStatus(r.status) === 'rejected');
    const deleted = roles.filter((r) => normalizeUserStatus(r.status) === 'deleted');

    if (deleted.length && !active.length) {
      user.status = 'deleted';
      user.role = deleted[0].role_code;
      return;
    }

    if (rejected.length && !active.length && !pending.length) {
      user.status = 'rejected';
      user.role = rejected[0].role_code;
      return;
    }

    if (suspended.length && !active.length) {
      user.status = 'suspended';
      user.role = suspended[0].role_code;
      return;
    }

    const primary =
      active.find((r) => r.role_code === 'teacher') ||
      active.find((r) => r.role_code === 'student') ||
      pending.find((r) => r.role_code === 'teacher') ||
      pending.find((r) => r.role_code === 'student') ||
      roles[0];

    if (primary) {
      user.role = primary.role_code;
      // IAM account stays active; gating is based on user_roles existing
      user.status = 'active';
    }
  }

  private async routeUserByRoles(
    user: UserModel,
    overview: UserRoleOverview | null,
    organizationId: string
  ): Promise<void> {
    const roles = overview?.roles ?? [];

    // No course user roles yet — still enter the dashboard with the selected organization.
    // Limited/public access is handled in-app instead of blocking at org picker.
    if (!roles.length) {
      if (user.role === 'student') {
        const studentId = user.id ?? '';
        try {
          const res: any = await firstValueFrom(
            this.assignTeacherService.getAssignedTeachers(studentId, organizationId)
          );
          const data = res?.data ?? res;
          const list = Array.isArray(data) ? data : [];
          this.commonService.hasAssignedTeachers = list.length > 0;
        } catch {
          this.commonService.hasAssignedTeachers = false;
        }
      }
      this.router.navigate([this.postLoginTarget()]);
      return;
    }

    if (user.status === 'deleted') {
      this.router.navigate(['/approval-pending'], {
        state: {
          infoMessage: 'Your account has been deleted. Please contact your organization.',
        },
      });
      return;
    }

    if (user.status === 'rejected') {
      this.router.navigate(['/approval-pending'], {
        state: {
          infoMessage: 'Your access request was rejected. Please contact your organization.',
        },
      });
      return;
    }

    if (user.status === 'suspended') {
      this.router.navigate(['/approval-pending'], {
        state: {
          infoMessage: 'Your account has been suspended. Please contact your organization.',
        },
      });
      return;
    }

    if (user.role === 'student') {
      const studentId = user.id ?? '';
      try {
        const res: any = await firstValueFrom(
          this.assignTeacherService.getAssignedTeachers(studentId, organizationId)
        );
        const data = res?.data ?? res;
        const list = Array.isArray(data) ? data : [];
        this.commonService.hasAssignedTeachers = list.length > 0;
      } catch {
        this.commonService.hasAssignedTeachers = false;
      }
    }

    this.router.navigate([this.postLoginTarget()]);
  }

  /** A teacher join link opened before signing in takes priority over the dashboard. */
  private postLoginTarget(): string {
    const code = this.session.pendingJoinCode();
    return code ? `/join/${encodeURIComponent(code)}` : '/dashboard';
  }

  private persistUserSession(
    jwt: string,
    user: UserModel,
    authProvider: string,
    accountLoginType: LoginType = 'user'
  ): void {
    this.session.patch({ isAuthenticated: true });
    this.session.patch({
      authToken: jwt,
      isAuthenticated: true,
      authProvider,
      loginDetails: user,
      loginType: accountLoginType,
      contextMode: null,
      contextRoleCodes: [],
      ...(user.organization_id ? { organizationId: user.organization_id } : {}),
    });
    this.commonService.loginedUserInfo = user;
  }

  private persistOrganizationSession(
    jwt: string,
    profile: Record<string, unknown>,
    authProvider: string
  ): void {
    const mappedOrg = mapOrganizationToUserShape({ ...profile, jwt });
    this.session.patch({ isAuthenticated: true });
    this.session.patch({
      authToken: jwt,
      isAuthenticated: true,
      authProvider,
      loginType: 'organization',
      // An organization account does not join teachers; drop a link saved earlier.
      pendingJoinCode: null,
      organizationId: mappedOrg.id ?? '',
      loginDetails: mappedOrg,
      userRoles: [],
      contextMode: null,
      contextRoleCodes: [],
    });
    this.commonService.loginedUserInfo = mappedOrg;
  }
}
