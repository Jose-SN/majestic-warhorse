import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { PARTICLE_ROUTES_LIST } from './constants/common-constant';
import { CommonService } from './shared/services/common.service';
import { Subject, takeUntil } from 'rxjs';
import { IModelInfo } from './components/common-dialog/model/popupmodel';
import { CommonDialogComponent } from './components/common-dialog/common-dialog.component';
import { COMPONENT_NAME } from './constants/popup-constants';
import { FileViwerComponent } from './components/file-viwer/file-viwer.component';
import { AssignTeachersComponent } from './components/assign-teachers/assign-teachers.component';
import { AppContextService } from './core/app-context.service';
import { SessionFacade } from './store/session/session.facade';
import { CoursesFacade } from './store/courses/courses.facade';
import { RosterDisplayService } from './services/api-service/roster-display.service';
import { TeacherStudentMapFacade } from './store/teacher-student-map/teacher-student-map.facade';
import { DashboardService } from './pages/dashboard/dashboard.service';
import {
  HealthCheckService,
  ServicesHealthState,
} from './services/api-service/health-check.service';
import { BrandingService } from './core/branding/branding.service';
import { ThemeService } from './core/theme/theme.service';
import { OAuthService } from './core/auth/oauth.service';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'majestic-warhorse';
  readonly activeRouteName = signal('');
  readonly isDialogOpen = signal(false);
  readonly healthState = signal<ServicesHealthState | null>(null);
  public betaVersionText = `BETA v${environment.appVersion}`;
  private destroy$ = new Subject<void>();
  readonly commonDialogComponent = viewChild.required(CommonDialogComponent);
  readonly popupModelInfo = signal<IModelInfo>({} as IModelInfo);
  public PARTICLE_ROUTES_LIST: string[] = PARTICLE_ROUTES_LIST;

  constructor(
    private router: Router,
    private commonService: CommonService,
    private appContext: AppContextService,
    private session: SessionFacade,
    private coursesFacade: CoursesFacade,
    private rosterDisplay: RosterDisplayService,
    private teacherStudentMapFacade: TeacherStudentMapFacade,
    private dashboardService: DashboardService,
    private healthCheckService: HealthCheckService,
    private brandingService: BrandingService,
    private themeService: ThemeService,
    private oauthService: OAuthService
  ) {}

  ngOnInit() {
    this.themeService.init();
    this.brandingService.init();
    // Native (Capacitor) OAuth redirect handling; no-op on the web.
    this.oauthService.initDeepLinkListener();

    this.healthCheckService.state$.pipe(takeUntil(this.destroy$)).subscribe((state) => {
      this.healthState.set(state);
    });
    // One-time health check on app load only
    this.healthCheckService.checkOnAppLoad().pipe(takeUntil(this.destroy$)).subscribe();

    // Resolve the application id (app/get) once — every API request needs the
    // x-app-id header, and login needs it before it can run. Cached in the store.
    this.appContext.ensureAppId().catch((error) => {
      console.error('Error loading application context:', error);
    });

    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.activeRouteName.set(event?.url?.split('/')?.[1]?.toUpperCase());
      }
    });
    this.commonService
      .getOpenpopupModelHandle()
      .pipe(takeUntil(this.destroy$))
      .subscribe((modelInfo: IModelInfo) => {
        this.loadPopupComponent(modelInfo);
      });
    this.commonService
      .closePopupModelHandle()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.closeModel();
      });
    // Already signed in on a hard refresh: warm the shared data in the store so
    // pages read from it instead of each fetching on their own. On a fresh login
    // the post-login workflow does the same. loadUsers is deduped in IamFacade.
    if (this.session.isAuthenticated()) {
      // User list (users/get-for-users): needed by dashboard, rosters, approvals.
      this.dashboardService.getAllUsers();
      this.loadCoreData();
    }
  }

  /**
   * Dispatch the shared data loads once on authenticated app load (login or
   * hard refresh) so the store is populated before any page reads it. Views
   * (e.g. the dashboard overview) read these from the courses store selectors
   * instead of fetching on their own.
   */
  private loadCoreData(): void {
    // Course list (course/get): the dashboard and course pages all read it.
    this.coursesFacade.loadCourses();
    // Course status list (status/get): drives completion % and ratings.
    // Mirrors CourseDetailsService.getOrganizationStatusQuery(): scope statuses
    // to the active organization when known, otherwise load all.
    const organizationId =
      this.session.organizationId() || this.commonService.loginedUserInfo?.organization_id || '';
    this.coursesFacade.loadCourseStatusList(
      organizationId ? { organization_id: organizationId } : {}
    );

    // Organization accounts need the rosters and their mapping across the
    // teacher/student list and assignment pages, so warm them once here. Each
    // loader is deduped (store-backed), so the pages reuse this instead of
    // fetching again. Other roles don't see these lists, so skip the requests.
    const role = this.commonService.loginedUserInfo?.role || this.session.loginType();
    if (organizationId && role === 'organization') {
      void this.rosterDisplay.loadTeachers(organizationId, 'active'); // teachers/get
      void this.rosterDisplay.loadStudents(organizationId, 'active'); // students/get
      void this.teacherStudentMapFacade.loadRelationships(); // teacher-students/get
    }
  }

  retryHealthCheck(): void {
    this.healthCheckService.checkAll({ force: true }).pipe(takeUntil(this.destroy$)).subscribe();
  }

  dismissHealthBanner(): void {
    this.healthCheckService.dismissBanner();
  }

  loadPopupComponent(modelInfo: IModelInfo) {
    this.commonDialogComponent().title = modelInfo.title;
    let componentName;
    switch (modelInfo.componentName) {
      case COMPONENT_NAME.FILE_VIEWER:
        componentName = FileViwerComponent;
        break;
      case COMPONENT_NAME.ASSIGN_TEACHER:
        componentName = AssignTeachersComponent;
        break;
    }
    this.commonDialogComponent().loadComponent(componentName, { popupModelInfo: modelInfo });
    this.popupModelInfo.set(modelInfo);
    this.isDialogOpen.set(true);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  closeModel() {
    this.isDialogOpen.set(!this.isDialogOpen());
    this.popupModelInfo.set({} as IModelInfo);
  }
}
