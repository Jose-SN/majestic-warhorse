import { createFeatureSelector, createSelector } from '@ngrx/store';
import { PRIVACY_FEATURE_KEY, PrivacyState } from './privacy.state';

export const selectPrivacyState = createFeatureSelector<PrivacyState>(PRIVACY_FEATURE_KEY);

export const selectPrivacyBusy = createSelector(selectPrivacyState, (state) => state.busy);
