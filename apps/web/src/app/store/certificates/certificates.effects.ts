import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { CertificatesApiService } from '@web-app/services/api-service/certificates-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { CertificatesActions } from './certificates.actions';

@Injectable()
export class CertificatesEffects {
  private readonly actions$ = inject(Actions);
  private readonly certificatesApi = inject(CertificatesApiService);

  loadMine$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.loadMine),
      switchMap(({ userId }) =>
        this.certificatesApi.getMine(userId).pipe(
          map((certificates) => CertificatesActions.loadMineSuccess({ certificates })),
          catchError((error) =>
            of(CertificatesActions.loadMineFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  check$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.check),
      switchMap(({ userId, courseId }) =>
        this.certificatesApi.check(userId, courseId).pipe(
          map((eligibility) => CertificatesActions.checkSuccess({ eligibility })),
          catchError((error) =>
            of(CertificatesActions.checkFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadOrg$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.loadOrg),
      switchMap(() =>
        this.certificatesApi.getOrganization().pipe(
          map(({ certificates, courses }) => CertificatesActions.loadOrgSuccess({ certificates, courses })),
          catchError((error) =>
            of(CertificatesActions.loadOrgFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  award$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.award),
      exhaustMap(({ userId, courseId, issuedAt }) =>
        this.certificatesApi.award(userId, courseId, issuedAt).pipe(
          map((certificate) => CertificatesActions.awardSuccess({ certificate })),
          catchError((error) =>
            of(CertificatesActions.awardFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadTemplate$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.loadTemplate),
      switchMap(({ organizationId }) =>
        this.certificatesApi.getTemplate(organizationId).pipe(
          map((template) => CertificatesActions.loadTemplateSuccess({ template })),
          catchError((error) =>
            of(CertificatesActions.loadTemplateFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveTemplate$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.saveTemplate),
      exhaustMap(({ template }) =>
        this.certificatesApi.saveTemplate(template).pipe(
          map((saved) => CertificatesActions.saveTemplateSuccess({ template: saved })),
          catchError((error) =>
            of(CertificatesActions.saveTemplateFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  issue$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CertificatesActions.issue),
      exhaustMap(({ userId, courseId }) =>
        this.certificatesApi.issue(userId, courseId).pipe(
          map((certificate) => CertificatesActions.issueSuccess({ certificate })),
          catchError((error) =>
            of(CertificatesActions.issueFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
