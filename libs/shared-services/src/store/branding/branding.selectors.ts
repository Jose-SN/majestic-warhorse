import { createFeatureSelector, createSelector } from '@ngrx/store';
import { BRANDING_FEATURE_KEY, BrandingState } from './branding.state';

export const selectBrandingState = createFeatureSelector<BrandingState>(BRANDING_FEATURE_KEY);

export const selectBranding = createSelector(selectBrandingState, (state) => state.branding);
export const selectBrandingLoading = createSelector(selectBrandingState, (state) => state.loading);
export const selectBrandingError = createSelector(selectBrandingState, (state) => state.error);
