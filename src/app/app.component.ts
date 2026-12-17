import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { NgClass } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NgxSpinnerModule } from 'ngx-spinner';
import { ParticleComponent } from './particle/particle.component';
import { PARTICLE_ROUTES_LIST } from './constants/common-constant';
import { CommonService } from './shared/services/common.service';
import { Subject, takeUntil } from 'rxjs';
import { IModelInfo } from './components/common-dialog/model/popupmodel';
import { ActivityToastStackComponent } from './components/activity-toast-stack/activity-toast-stack.component';
import { CommonDialogComponent } from './components/common-dialog/common-dialog.component';
import { COMPONENT_NAME } from './constants/popup-constants';
import { FileViwerComponent } from './components/file-viwer/file-viwer.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { AppContextService } from './core/app-context.service';
import { SessionFacade } from './store/session/session.facade';
import { AppDataBootstrapService } from './shared/services/app-data-bootstrap.service';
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
  imports: [
    NgClass,
    RouterOutlet,
    NgxSpinnerModule,
    ParticleComponent,
    CommonDialogComponent,
    ActivityToastStackComponent,
  ],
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
    private appDataBootstrap: AppDataBootstrapService,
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
      // Warm the shared store data. On a fresh login the post-login workflow
      // does the same, since this component is already alive and ngOnInit
      // won't run again.
      this.appDataBootstrap.loadCoreData();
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
      case COMPONENT_NAME.CONFIRM:
        componentName = ConfirmDialogComponent;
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
    // If a confirm dialog is open and the user closed it via the header X,
    // treat it as a cancel. No-op when nothing is pending.
    this.commonService.settleConfirm(false);
    this.isDialogOpen.set(!this.isDialogOpen());
    this.popupModelInfo.set({} as IModelInfo);
  }
}
