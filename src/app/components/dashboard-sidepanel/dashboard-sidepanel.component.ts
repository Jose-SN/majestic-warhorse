import { CommonModule } from '@angular/common';
import { SessionFacade } from 'src/app/store/session/session.facade';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  signal,
  viewChild,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Subject, catchError, filter, of, take, takeUntil } from 'rxjs';
import { isUpcomingLiveClass } from 'src/app/components/dashboard-overview/dashboard-overview.view-model';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import {
  DASHBOARD_NAV_ACTIVE_SEGMENTS,
  DASHBOARD_NAV_ROUTES,
  isDashboardNavActive,
} from 'src/app/pages/dashboard/dashboard-routes.config';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { AppService } from 'src/app/shared/services/app.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { IModelInfo } from '../common-dialog/model/popupmodel';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { BrandingService } from 'src/app/core/branding/branding.service';

const MORE_STORAGE_KEY = 'mw-sidebar-more';

interface SideNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  segments: readonly string[];
  /** Disabled while the shell has navigation locked (e.g. approval pending). */
  lockable: boolean;
}

function sideNavItem(
  id: string,
  label: string,
  icon: string,
  route: string,
  segments: readonly string[],
  lockable = true
): SideNavItem {
  return { id, label, icon, route, segments, lockable };
}

function buildMainItems(role: string): SideNavItem[] {
  const routes = DASHBOARD_NAV_ROUTES;
  const active = DASHBOARD_NAV_ACTIVE_SEGMENTS;
  const staff =
    role === 'organization' || role === 'teacher'
      ? [
          sideNavItem('people', 'People', 'group', role === 'organization' ? routes.teachers : routes.students, active.people, false),
          sideNavItem('reports', 'Reports', 'monitoring', routes.reports, active.reports),
        ]
      : [];
  const assessments = sideNavItem('assessments', 'Assessments', 'quiz', routes.assessments, active.assessments);
  return [
    sideNavItem('home', 'Home', 'home', routes.overview, active.overview),
    sideNavItem('courses', 'My courses', 'menu_book', routes.courses, active.courses),
    sideNavItem('live-classes', 'Live classes', 'videocam', routes.liveClasses, active.liveClasses),
    sideNavItem('ai-mode', 'AI study assistant', 'auto_awesome', routes.aiMode, active.aiMode),
    sideNavItem('insights', 'Learning insights', 'insights', routes.learningHistory, active.learningHistory),
    sideNavItem('certificates', 'Certificates', 'workspace_premium', routes.certificates, active.certificates),
    ...staff,
    assessments,
    sideNavItem('settings', 'Settings', 'settings', routes.settings, active.settings),
  ];
}

const MORE_ITEMS: SideNavItem[] = [
  sideNavItem('library', 'Library', 'grid_view', DASHBOARD_NAV_ROUTES.library, DASHBOARD_NAV_ACTIVE_SEGMENTS.library),
  sideNavItem('calendar', 'Learning calendar', 'calendar_month', DASHBOARD_NAV_ROUTES.learningCalendar, DASHBOARD_NAV_ACTIVE_SEGMENTS.learningCalendar),
  sideNavItem('pricing', 'Pricing', 'payments', DASHBOARD_NAV_ROUTES.pricing, DASHBOARD_NAV_ACTIVE_SEGMENTS.pricing),
  sideNavItem('how-it-works', 'How it works', 'route', DASHBOARD_NAV_ROUTES.howItWorks, DASHBOARD_NAV_ACTIVE_SEGMENTS.howItWorks, false),
  sideNavItem('website', 'Website', 'language', DASHBOARD_NAV_ROUTES.website, DASHBOARD_NAV_ACTIVE_SEGMENTS.website, false),
];

@Component({
  selector: 'app-dashboard-sidepanel',
  imports: [FormsModule, CommonModule, RouterModule],
  templateUrl: './dashboard-sidepanel.component.html',
  styleUrl: './dashboard-sidepanel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardSidepanelComponent implements OnInit, OnDestroy {
  readonly navDisabled = input(false);
  @Input() collapsed = false;
  readonly collapsedChange = output<boolean>();
  public mobMenu: boolean = false;
  public loginedUserPrivilege: string = '';
  readonly loginedUserInfo = signal<UserModel>({} as UserModel);
  public userMenuOpen = false;
  public currentYear: number = new Date().getFullYear();
  private destroy$ = new Subject<void>();
  public showAssigningPopup: boolean = false;
  readonly brandLogo = signal('assets/images/petaxai-learning-logo.svg');
  readonly brandIcon = signal('assets/images/petaxai-learning-icon.svg');
  readonly appName = signal('PetaxAI Learning');
  /** Tracks the active URL so nav highlighting recomputes under OnPush. */
  private readonly currentUrl = signal('');
  private readonly liveClassesFacade = inject(LiveClassesFacade);
  private readonly upcomingClasses = toSignal(this.liveClassesFacade.upcoming$, { initialValue: null });
  readonly upcomingCount = computed(() => {
    const now = Date.now();
    return (this.upcomingClasses() ?? []).filter((liveClass) => isUpcomingLiveClass(liveClass, now)).length;
  });
  mainItems: SideNavItem[] = [];
  readonly moreItems = MORE_ITEMS;
  /** Anything other than the exact stored value 'open' reads as closed. */
  readonly moreOpen = signal(localStorage.getItem(MORE_STORAGE_KEY) === 'open');

  readonly userMenuRef = viewChild<ElementRef<HTMLElement>>('userMenu');
  public popupModelInfo: IModelInfo = {
    title: 'Assign Teacher',
    isDynamicContent: true,
    data: null,
  } as IModelInfo;
  public assignedTo: FormControl = new FormControl([]);

  constructor(
    private session: SessionFacade,
    public commonService: CommonService,
    private router: Router,
    public appService: AppService,
    private logoutService: LogoutService,
    private brandingService: BrandingService
  ) {
    this.loginedUserPrivilege = this.commonService.loginedUserInfo?.role || '';
    this.mainItems = buildMainItems(this.loginedUserPrivilege);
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

    this.currentUrl.set(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));

    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((branding) => {
      this.brandLogo.set(
        this.withCacheBust(this.brandingService.displayLogoUrl(branding), branding.updatedAt)
      );
      this.brandIcon.set(
        this.withCacheBust(this.brandingService.displayFaviconUrl(branding), branding.updatedAt)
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

    this.setCollapsed(this.session.sidebarCollapsed(), false);
    this.loadUpcomingClassesOnce();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  isNavActive(segments: readonly string[]): boolean {
    return isDashboardNavActive(this.currentUrl(), segments);
  }

  onNavClick(event: Event): void {
    if (this.disableListItems()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  toggleMore(): void {
    this.moreOpen.update((open) => !open);
    localStorage.setItem(MORE_STORAGE_KEY, this.moreOpen() ? 'open' : 'closed');
  }

  /** Fills the Live classes badge when no page has loaded the classes yet. */
  private loadUpcomingClassesOnce(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    if (!userId || this.upcomingClasses() !== null) {
      return;
    }
    this.liveClassesFacade
      .loadUpcoming(userId)
      .pipe(take(1), catchError(() => of([])), takeUntil(this.destroy$))
      .subscribe();
  }

  navigateToHome(): void {
    if (this.disableListItems()) {
      return;
    }
    void this.router.navigate([DASHBOARD_NAV_ROUTES.overview]);
  }

  disableListItems(): boolean {
    return this.navDisabled();
  }

  @HostBinding('class.sidepanel--nav-disabled')
  get isNavLocked(): boolean {
    return this.disableListItems();
  }

  @HostBinding('class.sidepanel--collapsed')
  get isCollapsedHost(): boolean {
    return this.collapsed;
  }

  toggleCollapsed(event?: Event): void {
    event?.stopPropagation();
    this.setCollapsed(!this.collapsed);
  }

  private setCollapsed(value: boolean, persist = true): void {
    this.collapsed = value;
    this.collapsedChange.emit(value);
    if (!persist) {
      return;
    }
    this.session.setSidebarCollapsed(value);
  }

  get isOrganizationAccount(): boolean {
    return (
      this.session.loginType() === 'organization' ||
      this.loginedUserInfo().role === 'organization'
    );
  }

  get userAccountTypeLabel(): string {
    return this.isOrganizationAccount ? 'Organization' : 'User';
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
      this.loginedUserPrivilege || this.loginedUserInfo().role || ''
    );
  }

  get hasProfileImage(): boolean {
    const info = this.loginedUserInfo();
    return !!(info.profileImage || info.profile_image)?.trim();
  }

  get profileImageUrl(): string {
    const info = this.loginedUserInfo();
    return info.profileImage || info.profile_image || this.brandLogo();
  }

  get userInitial(): string {
    const source = this.userDisplayName || this.userEmail || 'U';
    return source.charAt(0).toUpperCase();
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
    return !this.isOrganizationAccount && this.loginedUserPrivilege !== 'organization';
  }

  get hasDashboardPermission(): boolean {
    return !this.disableListItems();
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen) {
      return;
    }

    const menu = this.userMenuRef()?.nativeElement;
    if (menu && !menu.contains(event.target as Node)) {
      this.userMenuOpen = false;
    }
  }

  goToHowItWorks(): void {
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.howItWorks]);
  }

  goToWebsite(): void {
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.website]);
  }

  goToAccount(): void {
    if (!this.hasDashboardPermission) {
      return;
    }
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.account]);
  }

  goToSwitchOrganization(): void {
    if (!this.hasDashboardPermission) {
      return;
    }
    this.closeUserMenu();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.switchOrg], { queryParams: { switch: true } });
  }

  logOut(): void {
    this.closeUserMenu();
    this.logoutService.logOutApplication();
  }

  onUpgradeToPro(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.pricing]);
  }

  openPetaxAiSite(): void {
    window.open('https://www.petaxai.com', '_blank', 'noopener,noreferrer');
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
