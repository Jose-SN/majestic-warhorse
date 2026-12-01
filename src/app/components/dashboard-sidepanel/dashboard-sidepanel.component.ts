import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  input,
  signal,
  viewChild,
  output,
} from '@angular/core';
import { FormControl, FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Subject, filter, takeUntil } from 'rxjs';
import {
  DASHBOARD_NAV_ACTIVE_SEGMENTS,
  DASHBOARD_NAV_ROUTES,
  isDashboardNavActive,
} from 'src/app/pages/dashboard/dashboard-routes.config';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { AppService } from 'src/app/shared/services/app.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { IModelInfo } from '../common-dialog/model/popupmodel';
import { AuthService } from 'src/app/services/api-service/auth.service';
import { BrandingService } from 'src/app/core/branding/branding.service';

const SIDEBAR_COLLAPSED_KEY = 'mw-sidebar-collapsed';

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
  readonly navRoutes = DASHBOARD_NAV_ROUTES;
  readonly navActiveSegments = DASHBOARD_NAV_ACTIVE_SEGMENTS;

  readonly userMenuRef = viewChild<ElementRef<HTMLElement>>('userMenu');
  public popupModelInfo: IModelInfo = {
    title: 'Assign Teacher',
    isDynamicContent: true,
    data: null,
  } as IModelInfo;
  public assignedTo: FormControl = new FormControl([]);

  constructor(
    public commonService: CommonService,
    private router: Router,
    public appService: AppService,
    public authService: AuthService,
    private brandingService: BrandingService
  ) {
    this.loginedUserPrivilege = this.commonService.loginedUserInfo?.role || '';
  }

  ngOnInit(): void {
    const info = (this.commonService.loginedUserInfo ?? {}) as UserModel;
    info.profileImage = this.commonService.decodeUrl(
      (info.profileImage || info.profile_image) ?? ''
    );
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

    try {
      const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (stored === 'true' || stored === 'false') {
        this.setCollapsed(stored === 'true', false);
      }
    } catch {
      // ignore
    }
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
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(value));
    } catch {
      // ignore
    }
  }

  get isOrganizationAccount(): boolean {
    return (
      sessionStorage.getItem('loginType') === 'organization' ||
      this.loginedUserInfo().role === 'organization'
    );
  }

  get userAccountTypeLabel(): string {
    return this.isOrganizationAccount ? 'Organization' : 'User';
  }

  get userDisplayName(): string {
    const info = this.loginedUserInfo();
    if (this.isOrganizationAccount) {
      return info.name?.trim() || sessionStorage.getItem('activeOrganizationName')?.trim() || '';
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
    const fromSession = sessionStorage.getItem('activeOrganizationName')?.trim() || '';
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
    this.authService.logOutApplication();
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
