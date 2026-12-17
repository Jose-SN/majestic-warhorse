import { ChangeDetectionStrategy, Component, OnInit, OnDestroy, signal } from '@angular/core';
import { SessionFacade } from '@web-app/store/session/session.facade';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { DashboardSidepanelComponent } from '@web-app/components/layout/dashboard-sidepanel/dashboard-sidepanel.component';
import { DashboardMobileNavComponent } from '@web-app/components/layout/dashboard-mobile-nav/dashboard-mobile-nav.component';
import { Subject, filter, takeUntil } from 'rxjs';
import { CommonService } from '@web-app/shared/services/common.service';
import { CommonSearchProfileComponent } from '@web-app/components/common-search-profile/common-search-profile.component';
import { AssignTeacherService } from '@web-app/components/assign-teachers/assign-teacher.service';
import { DASHBOARD_NAV_ROUTES, DASHBOARD_TECHNICAL_BACKDROP_SEGMENTS, isDashboardNavActive } from './dashboard-routes.config';
import { BannerComponent } from '@web-app/shared/banner/banner.component';

@Component({
    selector: 'app-dashboard',
    imports: [
        FormsModule,
        CommonModule,
        RouterModule,
        DashboardSidepanelComponent,
        DashboardMobileNavComponent,
        CommonSearchProfileComponent,
        BannerComponent,
    ],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit, OnDestroy {
  public isMobileNav = false;
  public infoMessage: string = '';
  public sidebarCollapsed = false;
  /** Tracks the active URL so route-derived views recompute under OnPush. */
  private readonly currentUrl = signal('');
  private destroy$ = new Subject<void>();

  constructor(
    private session: SessionFacade,
    private commonService: CommonService,
    private router: Router,
    private assignTeacherService: AssignTeacherService
  ) {}

  get isAdminLogin() {
    return this.commonService.adminRoleType.includes(
      this.commonService?.loginedUserInfo?.role ?? ''
    );
  }

  get isApprovalPendingRoute(): boolean {
    return this.currentUrl().includes(DASHBOARD_NAV_ROUTES.approvalPending);
  }

  get showTechnicalBackdrop(): boolean {
    return isDashboardNavActive(this.currentUrl(), DASHBOARD_TECHNICAL_BACKDROP_SEGMENTS);
  }

  get isLiveClassesRoute(): boolean {
    return isDashboardNavActive(this.currentUrl(), ['live-classes']);
  }

  ngOnInit(): void {
    if (this.session.needsOrgPicker()) {
      this.router.navigate(['/org-picker']);
      return;
    }

    this.currentUrl.set(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));

    const loginedUserData = this.commonService.loginedUserInfo;
    const organizationId = this.session.organizationId() || loginedUserData?.organization_id || '';

    if (loginedUserData?.role === 'student') {
      const studentId = loginedUserData.id;
      if (studentId) {
        this.assignTeacherService.getAssignedTeachers(studentId, organizationId).subscribe({
          next: (res: any) => {
            const data = res?.data ?? res;
            const list = Array.isArray(data) ? data : [];
            this.commonService.hasAssignedTeachers = list.length > 0;
          },
          error: () => {
            this.commonService.hasAssignedTeachers = false;
          },
        });
      } else {
        this.commonService.hasAssignedTeachers = false;
      }
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  btnMobileMenu() {
    this.isMobileNav = !this.isMobileNav;
  }
}
