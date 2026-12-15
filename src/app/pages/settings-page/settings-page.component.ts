import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { CommonService } from 'src/app/shared/services/common.service';
import { canManageBranding } from 'src/app/shared/utils/session-role.util';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { AccountSettingsComponent } from '../account-settings/account-settings.component';
import { CustomizeAppComponent } from '../customize-app/customize-app.component';
import { OrgPermissionsComponent } from '../org-permissions/org-permissions.component';
import { PrivacySettingsComponent } from '../privacy-settings/privacy-settings.component';

export type SettingsTab = 'account' | 'permissions' | 'customize' | 'privacy';

interface TabInfo {
  id: SettingsTab;
  label: string;
  icon: string;
  title: string;
  description: string;
}

const TABS: TabInfo[] = [
  {
    id: 'account',
    label: 'Account & profile',
    icon: 'person',
    title: 'Settings',
    description: 'Manage your account details, sign-in and profile photo.',
  },
  {
    id: 'permissions',
    label: 'Org permissions',
    icon: 'admin_panel_settings',
    title: 'Organization permissions',
    description: 'See which capabilities each role holds in your organization.',
  },
  {
    id: 'customize',
    label: 'White-label & app',
    icon: 'palette',
    title: 'White-label and app customization',
    description: 'Customize the platform identity: name, logo, palette and certificate templates.',
  },
  {
    id: 'privacy',
    label: 'Privacy & exports',
    icon: 'shield',
    title: 'Privacy and data exports',
    description: 'Download a copy of your learning data or erase it.',
  },
];

/**
 * Settings shell: header, section switcher and the active section. The
 * organization-only sections (permissions, white-label) are hidden from other
 * roles, and their addresses fall back to the account section.
 */
@Component({
  selector: 'app-settings-page',
  imports: [AccountSettingsComponent, CustomizeAppComponent, OrgPermissionsComponent, PrivacySettingsComponent],
  templateUrl: './settings-page.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly commonService = inject(CommonService);
  private readonly session = inject(SessionFacade);
  private readonly destroyRef = inject(DestroyRef);

  readonly activeTab = signal<SettingsTab>('account');

  /** Organization-only sections (white-label, permissions). */
  get showCustomizeTab(): boolean {
    return canManageBranding(this.commonService.loginedUserInfo?.role, this.session.loginType());
  }

  readonly tabs = computed(() =>
    TABS.filter((tab) => (tab.id === 'customize' || tab.id === 'permissions' ? this.showCustomizeTab : true))
  );
  readonly current = computed(() => TABS.find((tab) => tab.id === this.activeTab()) ?? TABS[0]);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const requested = params.get('tab');
      const tab = this.tabs().find((t) => t.id === requested);
      if (!tab) {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, 'account'], { replaceUrl: true });
        return;
      }
      this.activeTab.set(tab.id);
    });
  }

  setTab(tab: SettingsTab): void {
    if (this.activeTab() === tab || !this.tabs().some((t) => t.id === tab)) return;
    void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, tab]);
  }
}
