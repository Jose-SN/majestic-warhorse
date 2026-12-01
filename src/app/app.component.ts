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
import { AuthService } from './services/api-service/auth.service';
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
    private authService: AuthService,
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
    if (this.authService.isLoggedIn()) {
      this.dashboardService.getAllUsers();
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
