import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
  output,
} from '@angular/core';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { FormsModule } from '@angular/forms';

import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { NotificationBellComponent } from 'src/app/components/notification-bell/notification-bell.component';
import { Subject, filter, takeUntil } from 'rxjs';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import {
  DASHBOARD_NAV_ROUTES,
  isDashboardNavActive,
} from 'src/app/pages/dashboard/dashboard-routes.config';
import {
  ActivityFeedItem,
  DASHBOARD_DEMO_ACTIVITY_FEED,
} from 'src/app/components/dashboard-overview/data/dashboard-demo.data';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { ThemeService } from 'src/app/core/theme/theme.service';
import { AppThemeMode, ThemeOption } from 'src/app/core/theme/theme.model';

@Component({
  selector: 'app-search-profile',
  imports: [FormsModule, NotificationBellComponent, RouterLink],
  templateUrl: './common-search-profile.component.html',
  styleUrl: './common-search-profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommonSearchProfileComponent implements OnInit, OnDestroy {
  public isMobileNav = false;
  readonly routes = DASHBOARD_NAV_ROUTES;
  public profileUrl: string = '';
  public searchText: string = '';
  readonly isCourseDetailsRoute = signal(false);
  /** The home page has its own greeting, so the desktop bar shows no title there. */
  readonly isHomeRoute = signal(false);
  public userMenuOpen = false;
  public activityFeedOpen = false;
  public themeMenuOpen = false;
  readonly isMobileViewport = signal(false);
  readonly activityFeedItems = signal<ActivityFeedItem[]>([]);
  public themeOptions: ThemeOption[] = [];
  readonly activeTheme = signal<AppThemeMode>('dark');
  readonly mobNavchild = output<void>();
  public mobMenu: boolean = false;
  readonly loginedUserInfo = signal<UserModel>({} as UserModel);
  readonly brandLogo = signal('assets/images/petaxai-learning-logo.svg');
  readonly appName = signal('PetaxAI Learning');
  private destroy$ = new Subject<void>();
  private readonly mobileViewportMq =
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1024px)') : null;

  readonly userMenuRef = viewChild<ElementRef<HTMLElement>>('userMenu');
  readonly notificationMenuRef = viewChild<ElementRef<HTMLElement>>('notificationMenu');
  readonly themeMenuRef = viewChild<ElementRef<HTMLElement>>('themeMenu');

  constructor(
    private session: SessionFacade,
    private logoutService: LogoutService,
    public commonService: CommonService,
    public demoModeService: DemoModeService,
    private router: Router,
    private brandingService: BrandingService,
    private themeService: ThemeService
  ) {
    this.loginedUserInfo.set((this.commonService.loginedUserInfo ?? {}) as UserModel);
    this.profileUrl =
      (this.commonService.loginedUserInfo?.profileImage ||
        this.commonService.loginedUserInfo?.profile_image) ??
      '';
  }

  ngOnInit(): void {
    // Clone: loginedUserInfo comes from the (frozen) session store, so build a
    // new object rather than mutating it in place.
    const source = (this.commonService.loginedUserInfo ?? {}) as UserModel;
    const info: UserModel = {
      ...source,
      profileImage: this.commonService.decodeUrl(
        (source.profileImage || source.profile_image) ?? ''
      ),
    };
    this.loginedUserInfo.set(info);
    this.updateRouteContext(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event) => this.updateRouteContext(event.urlAfterRedirects));

    this.commonService
      .getActivityFeed$()
      .pipe(takeUntil(this.destroy$))
      .subscribe((items) => {
        this.activityFeedItems.set(items ?? []);
      });

    this.demoModeService.demoMode$.pipe(takeUntil(this.destroy$)).subscribe((isDemo) => {
      if (isDemo) {
        const feed = structuredClone(DASHBOARD_DEMO_ACTIVITY_FEED);
        this.activityFeedItems.set(feed);
        this.commonService.setActivityFeed(feed);
      }
    });

    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((branding) => {
      this.brandLogo.set(
        this.withCacheBust(this.brandingService.displayLogoUrl(branding), branding.updatedAt)
      );
      this.appName.set(branding.appName);
    });

    this.commonService
      .getUserProfile$()
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        if (!user) {
          return;
        }
        this.loginedUserInfo.set({
          ...user,
          profileImage: this.commonService.decodeUrl(
            (user.profileImage || user.profile_image) ?? ''
          ),
        });
      });

    this.themeOptions = this.themeService.options;
    this.activeTheme.set(this.themeService.mode);
    this.themeService.mode$.pipe(takeUntil(this.destroy$)).subscribe((mode) => {
      this.activeTheme.set(mode);
    });

    this.syncMobileViewport();
    this.mobileViewportMq?.addEventListener('change', this.onMobileViewportChange);
  }

  get themeTriggerIcon(): string {
    const match = this.themeOptions.find((o) => o.id === this.activeTheme());
    return match?.icon || 'palette';
  }

  ngOnDestroy(): void {
    this.mobileViewportMq?.removeEventListener('change', this.onMobileViewportChange);
    this.destroy$.next();
    this.destroy$.complete();
  }

  private readonly onMobileViewportChange = (): void => {
    this.syncMobileViewport();
  };

  private syncMobileViewport(): void {
    const next = this.mobileViewportMq?.matches ?? false;
    if (this.isMobileViewport() === next) {
      return;
    }
    this.isMobileViewport.set(next);
    this.closeThemeMenu();
  }

  get isOrganizationAccount(): boolean {
    return (
      this.session.loginType() === 'organization' ||
      this.loginedUserInfo().role === 'organization'
    );
  }

  get userDisplayName(): string {
    const info = this.loginedUserInfo();
    if (this.isOrganizationAccount) {
      return info.name?.trim() || this.session.activeOrganizationName()?.trim() || '';
    }

    const first = (info.firstName || info.first_name || '').trim();
    const last = (info.lastName || info.last_name || '').trim();
    return [first, last].filter(Boolean).join(' ');
  }

  get userEmail(): string {
    const info = this.loginedUserInfo();
    return info.email || info.contact?.email || '';
  }

  get userPhone(): string {
    const info = this.loginedUserInfo();
    return info.phone || info.contact?.phone || '';
  }

  get userRoleLabel(): string {
    return this.commonService.transformText(
      this.commonService.loginedUserInfo?.role || this.loginedUserInfo().role || ''
    );
  }

  get hasProfileImage(): boolean {
    const info = this.commonService.loginedUserInfo || this.loginedUserInfo();
    return !!(info?.profileImage || info?.profile_image)?.trim();
  }

  get profileImageUrl(): string {
    const info = this.commonService.loginedUserInfo || this.loginedUserInfo();
    const url = info?.profileImage || info?.profile_image || '';
    return url?.trim() ? this.commonService.decodeUrl(url) : this.brandLogo();
  }

  get organizationName(): string {
    const fromSession = this.session.activeOrganizationName()?.trim() || '';
    if (fromSession) {
      return fromSession;
    }

    if (this.isOrganizationAccount) {
      return this.loginedUserInfo().name?.trim() || '';
    }

    return '';
  }

  get showSwitchOrganization(): boolean {
    return !this.isOrganizationAccount && this.loginedUserInfo().role !== 'organization';
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.closeActivityFeed();
    this.closeThemeMenu();
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  toggleActivityFeed(event: Event): void {
    event.stopPropagation();
    this.closeUserMenu();
    this.closeThemeMenu();
    this.activityFeedOpen = !this.activityFeedOpen;

    if (
      this.activityFeedOpen &&
      this.demoModeService.isDemoMode &&
      !this.activityFeedItems().length
    ) {
      this.activityFeedItems.set(structuredClone(DASHBOARD_DEMO_ACTIVITY_FEED));
    }
  }

  closeActivityFeed(): void {
    this.activityFeedOpen = false;
  }

  toggleThemeMenu(event: Event): void {
    event.stopPropagation();
    this.closeUserMenu();
    this.closeActivityFeed();
    this.themeMenuOpen = !this.themeMenuOpen;
  }

  closeThemeMenu(): void {
    this.themeMenuOpen = false;
  }

  selectTheme(mode: AppThemeMode): void {
    this.themeService.setTheme(mode);
    this.closeThemeMenu();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node;

    if (this.userMenuOpen) {
      const menu = this.userMenuRef()?.nativeElement;
      if (menu && !menu.contains(target)) {
        this.userMenuOpen = false;
      }
    }

    if (this.activityFeedOpen) {
      const notifications = this.notificationMenuRef()?.nativeElement;
      if (notifications && !notifications.contains(target)) {
        this.activityFeedOpen = false;
      }
    }

    if (this.themeMenuOpen) {
      const theme = this.themeMenuRef()?.nativeElement;
      if (theme && !theme.contains(target)) {
        this.themeMenuOpen = false;
      }
    }
  }

  goToAccount(): void {
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.account]);
  }

  goToSwitchOrganization(): void {
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.switchOrg], { queryParams: { switch: true } });
  }

  navigateBackToCourses(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courses]);
  }

  private updateRouteContext(url: string): void {
    this.isCourseDetailsRoute.set(url.includes(DASHBOARD_NAV_ROUTES.courseDetails));
    this.isHomeRoute.set(isDashboardNavActive(url, ['dashboard']));
  }

  logOut(): void {
    this.closeUserMenu();
    this.logoutService.logOutApplication();
  }

  btnMob(): void {
    this.mobNavchild.emit();
    this.isMobileNav = !this.isMobileNav;
  }

  setInputSearch(): void {
    this.commonService.setCommonSearchText(this.searchText);
  }

  toggleDemoMode(): void {
    this.demoModeService.toggleDemoMode();
  }

  private withCacheBust(url: string, version?: string): string {
    if (!url || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('assets/')) {
      return url;
    }
    const stamp = version || String(Date.now());
    try {
      const parsed = new URL(url, window.location.origin);
      parsed.searchParams.set('v', stamp);
      return parsed.toString();
    } catch {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}v=${encodeURIComponent(stamp)}`;
    }
  }
}
