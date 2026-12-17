import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { Location } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { postBrandingToFrame } from '@web-app/core/branding/branding-embed';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { CommonService } from '@web-app/shared/services/common.service';

@Component({
  selector: 'app-how-it-works-page',
  imports: [RouterModule],
  templateUrl: './how-it-works-page.component.html',
  styleUrl: './how-it-works-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowItWorksPageComponent implements OnInit, OnDestroy {
  readonly embedFrame = viewChild<ElementRef<HTMLIFrameElement>>('embedFrame');

  readonly embedUrl: SafeResourceUrl;
  readonly appName = signal('PetaxAI Learning');
  isLoggedIn = false;
  canCustomize = false;
  private destroy$ = new Subject<void>();
  private frameReady = false;

  constructor(
    private session: SessionFacade,
    private sanitizer: DomSanitizer,
    private brandingService: BrandingService,
    private router: Router,
    private location: Location,
    private commonService: CommonService
  ) {
    this.embedUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'assets/screens/how-it-works.html?embed=1'
    );
  }

  ngOnInit(): void {
    this.isLoggedIn = this.session.isAuthenticated();
    this.canCustomize =
      this.isLoggedIn && this.commonService.loginedUserInfo?.role === 'organization';

    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((branding) => {
      this.appName.set(branding.appName || this.appName());
      if (this.frameReady) {
        this.pushBranding();
      }
    });

    window.addEventListener('message', this.onFrameMessage);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    window.removeEventListener('message', this.onFrameMessage);
  }

  onFrameLoad(): void {
    this.frameReady = true;
    this.pushBranding();
  }

  private onFrameMessage = (event: MessageEvent): void => {
    if (event.origin !== window.location.origin) {
      return;
    }
    if (event.data?.type === 'mw-branding-ready') {
      this.frameReady = true;
      this.pushBranding();
    }
  };

  private pushBranding(): void {
    postBrandingToFrame(this.embedFrame()?.nativeElement, this.brandingService.branding);
  }

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
      return;
    }
    void this.router.navigate([this.isLoggedIn ? DASHBOARD_NAV_ROUTES.overview : '/login']);
  }

  goPrimary(): void {
    void this.router.navigate([this.isLoggedIn ? DASHBOARD_NAV_ROUTES.overview : '/login']);
  }

  goWebsite(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.website]);
  }

  goCustomize(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.customizeApp]);
  }
}
