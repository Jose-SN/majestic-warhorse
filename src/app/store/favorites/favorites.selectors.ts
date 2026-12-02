import { createFeatureSelector, createSelector } from '@ngrx/store';
import { FAVORITES_FEATURE_KEY, FavoritesState } from './favorites.state';

export const selectFavoritesState = createFeatureSelector<FavoritesState>(FAVORITES_FEATURE_KEY);

export const selectFavoritesLoading = createSelector(
  selectFavoritesState,
  (state) => state.loading
);
export const selectFavoritesError = createSelector(selectFavoritesState, (state) => state.error);
