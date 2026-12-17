import { createReducer, on } from '@ngrx/store';
import { FavoritesActions } from './favorites.actions';
import { initialFavoritesState } from './favorites.state';

export const favoritesReducer = createReducer(
  initialFavoritesState,

  on(FavoritesActions.loadFavorites, FavoritesActions.checkFavorite, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(
    FavoritesActions.loadFavoritesSuccess,
    FavoritesActions.checkFavoriteSuccess,
    (state) => ({ ...state, loading: false, error: null })
  ),
  on(
    FavoritesActions.loadFavoritesFailure,
    FavoritesActions.checkFavoriteFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(
    FavoritesActions.addFavorite,
    FavoritesActions.removeFavorite,
    FavoritesActions.removeFavoriteByCourse,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(
    FavoritesActions.addFavoriteSuccess,
    FavoritesActions.removeFavoriteSuccess,
    FavoritesActions.removeFavoriteByCourseSuccess,
    (state) => ({ ...state, saving: false, error: null })
  ),
  on(
    FavoritesActions.addFavoriteFailure,
    FavoritesActions.removeFavoriteFailure,
    FavoritesActions.removeFavoriteByCourseFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
