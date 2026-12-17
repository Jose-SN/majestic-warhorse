import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';

/**
 * Application logout orchestration. Lives here (not on SessionFacade) because it
 * also resets CommonService caches, and CommonService depends on SessionFacade —
 * injecting it into the facade would create a DI cycle.
 */
@Injectable({ providedIn: 'root' })
export class LogoutService {
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly router = inject(Router);

  /** Clear the session and caches, then return to /login (app context kept). */
  logOutApplication(): void {
    this.commonService.allUsersList = [];
    this.commonService.hasAssignedTeachers = null;
    // Keep app context so login/signup still send the correct app_id header.
    const appId = sessionStorage.getItem('app_id');
    const application = sessionStorage.getItem('application');
    this.session.clear();
    sessionStorage.clear();
    localStorage.clear();
    if (appId) {
      sessionStorage.setItem('app_id', appId);
    }
    if (application) {
      sessionStorage.setItem('application', application);
    }
    this.router.navigate(['/login']);
  }
}
