import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { CategoryManagerComponent } from 'src/app/components/category-manager/category-manager.component';
import { CertificateTemplateManagerComponent } from 'src/app/components/certificate-template-manager/certificate-template-manager.component';
import { PlatformAuditLogComponent } from 'src/app/components/platform-audit-log/platform-audit-log.component';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { CommonService } from 'src/app/shared/services/common.service';
import { canManageBranding } from 'src/app/shared/utils/session-role.util';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { AccountSettingsComponent } from '../account-settings/account-settings.component';
import { AffiliationsSettingsComponent } from '../affiliations-settings/affiliations-settings.component';
import { OrgInviteComponent } from '../org-invite/org-invite.component';
import { CustomizeAppComponent } from '../customize-app/customize-app.component';
import { OrgPermissionsComponent } from '../org-permissions/org-permissions.component';
import { PrivacySettingsComponent } from '../privacy-settings/privacy-settings.component';

export type SettingsTab =
  | 'account'
  | 'security'
  | 'privacy'
  | 'permissions'
  | 'invite'
  | 'roles'
  | 'customize'
  | 'categories'
  | 'certificates'
  | 'activity';

interface SectionInfo {
  id: SettingsTab;
  label: string;
  icon: string;
  title: string;
  description: string;
  group: 'organization' | 'account';
  /** Not for an organization account, which has no personal roles. */
  userOnly?: boolean;
  /** Header button that submits the form with this id (the form lives in the section). */
  save?: { label: string; formId: string };
}

const SECTIONS: SectionInfo[] = [
  {
    id: 'permissions',
    label: 'Roles and access',
    icon: 'shield_person',
    title: 'Roles and access',
    description: 'See which capabilities each role holds in your organization.',
    group: 'organization',
  },
  {
    id: 'invite',
    label: 'Invite people',
    icon: 'person_add',
    title: 'Invite people',
    description: 'Share sign-up links for teachers and students. You approve each request.',
    group: 'organization',
  },
  {
    id: 'customize',
    label: 'Branding',
    icon: 'palette',
    title: 'Branding',
    description: 'Customize the platform identity: name, logo, theme and colors.',
    group: 'organization',
    save: { label: 'Save branding', formId: 'branding-form' },
  },
  {
    id: 'categories',
    label: 'Course categories',
    icon: 'category',
    title: 'Course categories',
    description: 'Manage the categories instructors can tag courses with. Names are unique within your organization.',
    group: 'organization',
  },
  {
    id: 'certificates',
    label: 'Certificate template',
    icon: 'workspace_premium',
    title: 'Certificate template',
    description: 'Eligibility comes from each course’s completion rules. This template controls how issued certificates read.',
    group: 'organization',
  },
  {
    id: 'activity',
    label: 'Audit log',
    icon: 'history',
    title: 'Audit log',
    description: 'Recent administrative actions in your organization, newest first.',
    group: 'organization',
  },
  {
    id: 'account',
    label: 'Profile',
    icon: 'person',
    title: 'Your profile',
    description: 'Manage your personal details and profile photo.',
    group: 'account',
    save: { label: 'Save profile', formId: 'account-form' },
  },
  {
    id: 'roles',
    label: 'Roles and affiliations',
    icon: 'badge',
    title: 'Roles and affiliations',
    description: 'See where you act, which roles you hold, and ask for another role.',
    group: 'account',
    userOnly: true,
  },
  {
    id: 'security',
    label: 'Security',
    icon: 'lock',
    title: 'Security',
    description: 'Change the password you use to sign in.',
    group: 'account',
    save: { label: 'Update password', formId: 'account-form' },
  },
  {
    id: 'privacy',
    label: 'Privacy and data',
    icon: 'shield',
    title: 'Privacy and data',
    description: 'Download a copy of your learning data or erase it.',
    group: 'account',
  },
];

const ROLE_LABELS: Record<string, string> = {
  organization: 'Organization admin',
  teacher: 'Teacher',
  student: 'Student',
};

/**
 * Settings shell: a profile card and grouped section list on the left, the
 * active section on the right under a header with its title and save action.
 * Organization-only sections are hidden from other roles, and their addresses
 * fall back to the profile.
 */
@Component({
  selector: 'app-settings-page',
  imports: [
    AccountSettingsComponent,
    AffiliationsSettingsComponent,
    OrgInviteComponent,
    CategoryManagerComponent,
    CertificateTemplateManagerComponent,
    CustomizeAppComponent,
    OrgPermissionsComponent,
    PlatformAuditLogComponent,
    PrivacySettingsComponent,
  ],
  templateUrl: './settings-page.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly commonService = inject(CommonService);
  private readonly session = inject(SessionFacade);
  private readonly logout = inject(LogoutService);
  private readonly destroyRef = inject(DestroyRef);

  readonly activeTab = signal<SettingsTab>('account');

  /** Organization-only sections (branding, permissions, categories, templates, audit log). */
  get isOrganization(): boolean {
    return canManageBranding(this.commonService.loginedUserInfo?.role, this.session.loginType());
  }

  private readonly sections = computed(() =>
    SECTIONS.filter((section) =>
      section.group === 'organization' ? this.isOrganization : !section.userOnly || !this.isOrganization
    )
  );
  readonly organizationSections = computed(() => this.sections().filter((s) => s.group === 'organization'));
  readonly accountSections = computed(() => this.sections().filter((s) => s.group === 'account'));
  readonly current = computed(
    () => SECTIONS.find((s) => s.id === this.activeTab()) ?? SECTIONS.find((s) => s.id === 'account')!
  );

  readonly profile = computed(() => {
    const info = this.commonService.loginedUserInfo as unknown as
      | (Record<string, unknown> & { contact?: { email?: string } })
      | undefined;
    const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
    const person = [text(info?.['first_name'] ?? info?.['firstName']), text(info?.['last_name'] ?? info?.['lastName'])]
      .filter(Boolean)
      .join(' ');
    const name = person || text(info?.['name']) || 'Your account';
    const role = text(info?.['role']);
    return {
      name,
      initial: name.charAt(0).toUpperCase(),
      email: info?.contact?.email || text(info?.['email']),
      role: ROLE_LABELS[role] ?? (role ? role.charAt(0).toUpperCase() + role.slice(1) : ''),
      image: text(info?.['profile_image'] ?? info?.['profileImage']),
    };
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const requested = params.get('tab');
      const section = this.sections().find((s) => s.id === requested);
      if (!section) {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, 'account'], { replaceUrl: true });
        return;
      }
      this.activeTab.set(section.id);
    });
  }

  setTab(tab: SettingsTab): void {
    if (this.activeTab() === tab || !this.sections().some((s) => s.id === tab)) return;
    void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, tab]);
  }

  openMembers(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.people]);
  }

  signOut(): void {
    this.logout.logOutApplication();
  }
}
