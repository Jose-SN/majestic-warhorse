import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CERTIFICATES_FEATURE_KEY, CertificatesState } from './certificates.state';

export const selectCertificatesState =
  createFeatureSelector<CertificatesState>(CERTIFICATES_FEATURE_KEY);

export const selectMyCertificates = createSelector(
  selectCertificatesState,
  (state) => state.certificates
);

export const selectOrgCertificates = createSelector(
  selectCertificatesState,
  (state) => state.orgCertificates
);

export const selectOrgCourses = createSelector(selectCertificatesState, (state) => state.orgCourses);

export const selectCertificatesLoading = createSelector(
  selectCertificatesState,
  (state) => state.loading
);

export const selectCertificatesSaving = createSelector(
  selectCertificatesState,
  (state) => state.saving
);

export const selectCertificatesError = createSelector(
  selectCertificatesState,
  (state) => state.error
);
