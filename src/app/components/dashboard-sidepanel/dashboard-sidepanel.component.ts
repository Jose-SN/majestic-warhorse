import { CommonModule } from '@angular/common';
import { SessionFacade } from 'src/app/store/session/session.facade';
import {
  ChangeDetectionStrategy,
  Component,
  HostBinding,
  Input,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  signal,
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
import { AppService } from 'src/app/shared/services/app.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { IModelInfo } from '../common-dialog/model/popupmodel';
import { BrandingService } from 'src/app/core/branding/branding.service';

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

function buildMainItems(role: string, personal = false): SideNavItem[] {
  const routes = DASHBOARD_NAV_ROUTES;
  const active = DASHBOARD_NAV_ACTIVE_SEGMENTS;
  // On their own there is no organization roster; teachers and students find each other here.
  const people = personal
    ? sideNavItem('connections', 'Connections', 'diversity_3', routes.connections, active.connections, false)
    : sideNavItem('people', 'People', 'group', role === 'organization' ? routes.teachers : routes.students, active.people, false);
  const staff =
    role === 'organization' || role === 'teacher'
      ? [people, sideNavItem('reports', 'Reports', 'monitoring', routes.reports, active.reports)]
      : personal
        ? [people]
        : [];
  const assessments = sideNavItem('assessments', 'Assessments', 'quiz', routes.assessments, active.assessments);
  const tail = [
    sideNavItem('library', 'Library', 'grid_view', routes.library, active.library),
    sideNavItem('calendar', 'Learning calendar', 'calendar_month', routes.learningCalendar, active.learningCalendar),
    sideNavItem('pricing', 'Pricing', 'payments', routes.pricing, active.pricing),
    sideNavItem('settings', 'Settings', 'settings', routes.settings, active.settings),
  ];
  return [
    sideNavItem('home', 'Home', 'home', routes.overview, active.overview),
    sideNavItem('courses', 'My courses', 'menu_book', routes.courses, active.courses),
    sideNavItem('live-classes', 'Live classes', 'videocam', routes.liveClasses, active.liveClasses),
    sideNavItem('ai-mode', 'AI study assistant', 'auto_awesome', routes.aiMode, active.aiMode),
    sideNavItem('insights', 'Learning insights', 'insights', routes.learningHistory, active.learningHistory),
    sideNavItem('certificates', 'Certificates', 'workspace_premium', routes.certificates, active.certificates),
    ...staff,
    assessments,
    ...tail,
  ];
}

const HELP_ITEMS: SideNavItem[] = [
  sideNavItem(
    'how-it-works',
    'How it works',
    'route',
    DASHBOARD_NAV_ROUTES.howItWorks,
    DASHBOARD_NAV_ACTIVE_SEGMENTS.howItWorks,
    false
  ),
  sideNavItem(
    'website',
    'Website',
    'language',
    DASHBOARD_NAV_ROUTES.website,
    DASHBOARD_NAV_ACTIVE_SEGMENTS.website,
    false
  ),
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
  public currentYear: number = new Date().getFullYear();
  private destroy$ = new Subject<void>();
  public showAssigningPopup: boolean = false;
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
  readonly helpItems = HELP_ITEMS;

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
    private brandingService: BrandingService
  ) {
    this.loginedUserPrivilege = this.commonService.loginedUserInfo?.role || '';
    this.mainItems = buildMainItems(
      this.loginedUserPrivilege,
      this.session.contextMode() === 'personal'
    );
  }

  ngOnInit(): void {
    this.currentUrl.set(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));

    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((branding) => {
      this.brandIcon.set(
        this.withCacheBust(this.brandingService.displayFaviconUrl(branding), branding.updatedAt)
      );
      this.appName.set(branding.appName);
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
