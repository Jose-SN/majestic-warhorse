import { createReducer, on } from '@ngrx/store';
import { CertificatesActions } from './certificates.actions';
import { initialCertificatesState } from './certificates.state';

export const certificatesReducer = createReducer(
  initialCertificatesState,

  on(CertificatesActions.loadMine, CertificatesActions.check, (state) => ({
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
  on(CertificatesActions.checkSuccess, (state) => ({ ...state, loading: false, error: null })),
  on(
    CertificatesActions.loadMineFailure,
    CertificatesActions.checkFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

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
