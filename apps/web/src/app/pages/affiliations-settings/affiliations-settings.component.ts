import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  PostLoginWorkflowService,
  RoleIntent,
} from '@web-app/core/auth/post-login-workflow.service';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { getErrorMessage } from '@shared-services/store/iam/iam.utils';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';

interface RoleRow {
  role: RoleIntent;
  label: string;
  /** `active` once approved, `pending` while an admin has not answered, `none` if never requested. */
  state: 'active' | 'pending' | 'none' | 'rejected';
}

/** Plain-language names for the capability codes the server grants. */
const CAPABILITY_LABELS: Record<string, string> = {
  'course.view_public': 'Browse public courses',
  'course.enroll': 'Enroll in courses',
  'assignment.request': 'Ask a teacher to teach you',
  'course.create': 'Create courses',
  'assignment.manage': 'Manage your students',
  'assignment.approve': 'Approve student requests',
  'course.view_all': 'See every course in the organization',
  'course.view_assigned': 'See courses from your assigned teachers',
  'roster.view': 'See the organization roster',
  'roster.register': 'Request a place on the roster',
  'roster.approve': 'Approve teachers and students',
};

const STATE_LABEL: Record<RoleRow['state'], string> = {
  active: 'Approved',
  pending: 'Waiting for approval',
  rejected: 'Declined',
  none: 'Not requested',
};

/**
 * Where the user acts and in which roles. Inside an organization a teacher or
 * student role is requested and the admin approves it. On their own, anyone
 * studies at once and can become a teacher without approval.
 */
@Component({
  selector: 'app-affiliations-settings',
  imports: [RouterLink],
  templateUrl: './affiliations-settings.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AffiliationsSettingsComponent {
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly userRole = inject(UserRoleFacade);
  private readonly postLogin = inject(PostLoginWorkflowService);

  readonly connectionsRoute = DASHBOARD_NAV_ROUTES.connections;
  readonly busy = signal(false);

  readonly isPersonal = computed(() => this.session.contextMode() === 'personal');
  readonly contextName = computed(() =>
    this.isPersonal()
      ? 'On your own'
      : this.session.activeOrganizationName()?.trim() ||
        this.session.organizationName()?.trim() ||
        'Your organization'
  );

  /** Organization roles by code, as the overview last reported them. */
  private readonly orgRoleStates = computed(() => {
    const states = new Map<string, RoleRow['state']>();
    for (const entry of this.session.userRoles() as Array<{
      role_code?: string;
      status?: string;
    }>) {
      const code = entry?.role_code;
      if (!code) continue;
      const status = (entry.status ?? '').toLowerCase();
      const state: RoleRow['state'] =
        status === 'active' || status === 'approved'
          ? 'active'
          : status === 'rejected'
            ? 'rejected'
            : 'pending';
      // An approved role outranks a stale pending row for the same code.
      if (states.get(code) !== 'active') states.set(code, state);
    }
    return states;
  });

  readonly rows = computed<RoleRow[]>(() => {
    if (this.isPersonal()) {
      const teaches = this.session.hasCapability('assignment.manage');
      return [
        { role: 'student', label: 'Student', state: 'active' },
        { role: 'teacher', label: 'Independent teacher', state: teaches ? 'active' : 'none' },
      ];
    }
    const states = this.orgRoleStates();
    return [
      { role: 'teacher', label: 'Teacher', state: states.get('teacher') ?? 'none' },
      { role: 'student', label: 'Student', state: states.get('student') ?? 'none' },
    ];
  });

  readonly capabilities = computed(() =>
    this.session
      .userPermissions()
      .filter((code): code is string => typeof code === 'string')
      .map((code) => CAPABILITY_LABELS[code])
      .filter((label): label is string => !!label)
  );

  stateLabel(row: RoleRow): string {
    return row.role === 'student' && this.isPersonal() ? 'Always on' : STATE_LABEL[row.state];
  }

  canAsk(row: RoleRow): boolean {
    return row.state === 'none' || row.state === 'rejected';
  }

  actionLabel(row: RoleRow): string {
    if (this.isPersonal()) return 'Become a teacher';
    return row.state === 'rejected'
      ? `Ask again to be a ${row.role}`
      : `Request to be a ${row.role}`;
  }

  async ask(row: RoleRow): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      if (this.isPersonal()) {
        await firstValueFrom(this.userRole.becomeTeacher());
        await this.postLogin.refreshContext();
        this.notify('You can now teach on your own. Open Connections to invite students.');
      } else {
        await this.postLogin.joinOrganization(row.role, { skipRouting: true });
        this.notify(`Request sent. ${this.contextName()} will review it.`);
      }
    } catch (error) {
      this.notify(getErrorMessage(error), true);
    } finally {
      this.busy.set(false);
    }
  }

  private notify(message: string, isError = false): void {
    this.commonService.openToaster({
      message,
      messageType: isError ? TOASTER_MESSAGE_TYPE.ERROR : TOASTER_MESSAGE_TYPE.SUCCESS,
    });
  }
}
