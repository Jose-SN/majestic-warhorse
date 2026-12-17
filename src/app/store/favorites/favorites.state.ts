export const FAVORITES_FEATURE_KEY = 'favorites';

export interface FavoritesState {
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialFavoritesState: FavoritesState = {
  loading: false,
  saving: false,
  error: null,
};
