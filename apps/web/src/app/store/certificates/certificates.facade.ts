import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  ICertificate,
  ICertificateEligibility,
  ICertificateTemplate,
} from '@web-app/services/api-service/certificates-api.service';
import { CertificatesActions } from './certificates.actions';
import {
  selectCertificatesError,
  selectCertificatesLoading,
  selectCertificatesSaving,
  selectMyCertificates,
  selectOrgCertificates,
  selectOrgCourses,
} from './certificates.selectors';

/** Entry point for the certificates slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class CertificatesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly certificates$ = this.store.select(selectMyCertificates);
  readonly orgCertificates$ = this.store.select(selectOrgCertificates);
  readonly orgCourses$ = this.store.select(selectOrgCourses);
  readonly loading$ = this.store.select(selectCertificatesLoading);
  readonly saving$ = this.store.select(selectCertificatesSaving);
  readonly error$ = this.store.select(selectCertificatesError);

  loadMine(userId: string): void {
    this.store.dispatch(CertificatesActions.loadMine({ userId }));
  }

  /** Org admins: load the organization's certificates and its courses. */
  loadOrg(): void {
    this.store.dispatch(CertificatesActions.loadOrg());
  }

  /** One-shot (org admins): award a certificate, skipping the completion rules. */
  award(userId: string, courseId: string, issuedAt?: string): Observable<ICertificate> {
    return runAction(
      this.store,
      this.actions$,
      CertificatesActions.award({ userId, courseId, issuedAt }),
      CertificatesActions.awardSuccess.type,
      CertificatesActions.awardFailure.type,
      (action) => action['certificate'] as ICertificate
    );
  }

  /** One-shot: completion + eligibility for a course. */
  check(userId: string, courseId: string): Observable<ICertificateEligibility> {
    return runAction(
      this.store,
      this.actions$,
      CertificatesActions.check({ userId, courseId }),
      CertificatesActions.checkSuccess.type,
      CertificatesActions.checkFailure.type,
      (action) => action['eligibility'] as ICertificateEligibility
    );
  }

  /** One-shot (org admins): the organization's certificate template. */
  template(organizationId: string): Observable<ICertificateTemplate> {
    return runAction(
      this.store,
      this.actions$,
      CertificatesActions.loadTemplate({ organizationId }),
      CertificatesActions.loadTemplateSuccess.type,
      CertificatesActions.loadTemplateFailure.type,
      (action) => action['template'] as ICertificateTemplate
    );
  }

  /** One-shot (org admins): save the organization's certificate template. */
  saveTemplate(template: ICertificateTemplate): Observable<ICertificateTemplate> {
    return runAction(
      this.store,
      this.actions$,
      CertificatesActions.saveTemplate({ template }),
      CertificatesActions.saveTemplateSuccess.type,
      CertificatesActions.saveTemplateFailure.type,
      (action) => action['template'] as ICertificateTemplate
    );
  }

  /** One-shot: issue a certificate when eligible. */
  issue(userId: string, courseId: string): Observable<ICertificate> {
    return runAction(
      this.store,
      this.actions$,
      CertificatesActions.issue({ userId, courseId }),
      CertificatesActions.issueSuccess.type,
      CertificatesActions.issueFailure.type,
      (action) => action['certificate'] as ICertificate
    );
  }
}
