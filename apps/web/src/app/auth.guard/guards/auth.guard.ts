import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CanActivateFn } from '@angular/router';
import { SessionFacade } from '@shared-services/store/session/session.facade';

export const authGuard: CanActivateFn = () => {
  const session = inject(SessionFacade);
  const router = inject(Router);

  if (session.isAuthenticated()) {
    return true;
  } else {
    return router.parseUrl('/login');
  }
};
