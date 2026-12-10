import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { CommonService } from 'src/app/shared/services/common.service';
import { canManageBranding } from 'src/app/shared/utils/session-role.util';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { AccountSettingsComponent } from '../account-settings/account-settings.component';
import { CustomizeAppComponent } from '../customize-app/customize-app.component';
import { PrivacySettingsComponent } from '../privacy-settings/privacy-settings.component';

export type SettingsTab = 'account' | 'customize' | 'privacy';

@Component({
    selector: 'app-settings-page',
    imports: [AccountSettingsComponent, CustomizeAppComponent, PrivacySettingsComponent],
    templateUrl: './settings-page.component.html',
    styleUrl: './settings-page.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SettingsPageComponent implements OnInit, OnDestroy {
  readonly activeTab = signal<SettingsTab>('account');
  private destroy$ = new Subject<void>();
  private readonly session = inject(SessionFacade);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private commonService: CommonService
  ) {}

  get showCustomizeTab(): boolean {
    return canManageBranding(this.commonService.loginedUserInfo?.role, this.session.loginType());
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const tab = params.get('tab') as SettingsTab | null;
      const defaultTab: SettingsTab = 'account';

      if (!tab) {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, defaultTab], { replaceUrl: true });
        return;
      }

      if (tab === 'customize') {
        if (!this.showCustomizeTab) {
          void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, defaultTab], { replaceUrl: true });
          return;
        }
        this.activeTab.set('customize');
        return;
      }

      if (tab === 'account') {
        this.activeTab.set('account');
        return;
      }

      if (tab === 'privacy') {
        this.activeTab.set('privacy');
        return;
      }

      void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, defaultTab], { replaceUrl: true });
    });
  }

  setTab(tab: SettingsTab): void {
    if (tab === 'customize' && !this.showCustomizeTab) {
      return;
    }
    // 'privacy' and 'account' are available to every role.
    if (this.activeTab() === tab) {
      return;
    }
    void this.router.navigate([DASHBOARD_NAV_ROUTES.settings, tab]);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
