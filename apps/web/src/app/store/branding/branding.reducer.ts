import { createReducer, on } from '@ngrx/store';
import { BrandingActions } from './branding.actions';
import { initialBrandingState } from './branding.state';

export const brandingReducer = createReducer(
  initialBrandingState,

  on(BrandingActions.loadBranding, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(BrandingActions.loadBrandingSuccess, (state, { branding }) => ({
    ...state,
    branding,
    loading: false,
    error: null,
  })),
  on(BrandingActions.loadBrandingFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(BrandingActions.saveBranding, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(BrandingActions.saveBrandingSuccess, (state, { branding }) => ({
    ...state,
    branding,
    saving: false,
    error: null,
  })),
  on(BrandingActions.saveBrandingFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  })),

  on(BrandingActions.deleteBranding, (state) => ({
    ...state,
    saving: true,
    error: null,
  })),
  on(BrandingActions.deleteBrandingSuccess, (state) => ({
    ...state,
    branding: null,
    saving: false,
    error: null,
  })),
  on(BrandingActions.deleteBrandingFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  }))
);
