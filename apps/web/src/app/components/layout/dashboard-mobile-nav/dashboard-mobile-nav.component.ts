import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { CommonService } from '@web-app/shared/services/common.service';

export type MobileNavSection = 'overview' | 'courses' | 'network' | 'more' | 'ai-mode';

/** Floating bottom navigation for phones and tablets. The desktop shell shows the sidebar instead. */
@Component({
  selector: 'app-dashboard-mobile-nav',
  templateUrl: './dashboard-mobile-nav.component.html',
  styleUrl: './dashboard-mobile-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardMobileNavComponent {
  private readonly router = inject(Router);
  private readonly commonService = inject(CommonService);

  /** Emits after a tab is chosen, so the shell can close its off-canvas drawer. */
  readonly navigated = output<void>();

  private readonly currentUrl = signal(this.router.url);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));
  }

  isMobileNavActive(section: MobileNavSection): boolean {
    const url = this.currentUrl();
    switch (section) {
      case 'overview':
        return (
          url.includes(DASHBOARD_NAV_ROUTES.overview) ||
          url.includes(DASHBOARD_NAV_ROUTES.courseOverview) ||
          url === '/'
        );
      case 'ai-mode':
        return url.includes(DASHBOARD_NAV_ROUTES.aiMode);
      case 'courses':
        return url.includes(DASHBOARD_NAV_ROUTES.courses) || url.includes(DASHBOARD_NAV_ROUTES.courseDetails);
      case 'more':
        return (
          url.includes(DASHBOARD_NAV_ROUTES.more) ||
          url.includes(DASHBOARD_NAV_ROUTES.settings) ||
          url.includes(DASHBOARD_NAV_ROUTES.pricing) ||
          url.includes(DASHBOARD_NAV_ROUTES.library)
        );
      case 'network':
        return url.includes(DASHBOARD_NAV_ROUTES.people);
      default:
        return false;
    }
  }

  navigateMobile(section: MobileNavSection): void {
    this.navigated.emit();
    const role = this.commonService.loginedUserInfo?.role || '';

    const routes: Record<MobileNavSection, string> = {
      overview: DASHBOARD_NAV_ROUTES.overview,
      'ai-mode': DASHBOARD_NAV_ROUTES.aiMode,
      courses: DASHBOARD_NAV_ROUTES.courses,
      more: DASHBOARD_NAV_ROUTES.more,
      network:
        role === 'organization' ? DASHBOARD_NAV_ROUTES.teachers : DASHBOARD_NAV_ROUTES.students,
    };

    void this.router.navigate([routes[section]]);
  }
}
