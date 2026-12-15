import { createReducer, on } from '@ngrx/store';
import { CertificatesActions } from './certificates.actions';
import { initialCertificatesState } from './certificates.state';

export const certificatesReducer = createReducer(
  initialCertificatesState,

  on(CertificatesActions.loadMine, CertificatesActions.check, CertificatesActions.loadOrg, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(CertificatesActions.loadMineSuccess, (state, { certificates }) => ({
    ...state,
    certificates,
    loading: false,
    error: null,
  })),
  on(CertificatesActions.loadOrgSuccess, (state, { certificates, courses }) => ({
    ...state,
    orgCertificates: certificates,
    orgCourses: courses,
    loading: false,
    error: null,
  })),
  on(CertificatesActions.checkSuccess, (state) => ({ ...state, loading: false, error: null })),
  on(
    CertificatesActions.loadMineFailure,
    CertificatesActions.checkFailure,
    CertificatesActions.loadOrgFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(CertificatesActions.award, (state) => ({ ...state, saving: true, error: null })),
  on(CertificatesActions.awardSuccess, (state, { certificate }) => ({
    ...state,
    orgCertificates: [...state.orgCertificates, certificate].sort(
      (a, b) => Date.parse(b.issuedAt ?? '') - Date.parse(a.issuedAt ?? '')
    ),
    saving: false,
    error: null,
  })),
  // The form shows the reason the caller receives; the page-level error stays for load failures.
  on(CertificatesActions.awardFailure, (state) => ({ ...state, saving: false })),

  on(CertificatesActions.issue, (state) => ({ ...state, saving: true, error: null })),
  on(CertificatesActions.issueSuccess, (state, { certificate }) => ({
    ...state,
    certificates: [
      ...state.certificates.filter((c) => c.courseId !== certificate.courseId),
      certificate,
    ],
    saving: false,
    error: null,
  })),
  on(CertificatesActions.issueFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  }))
);
