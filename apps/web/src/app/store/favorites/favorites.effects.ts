import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { FavoritesApiService } from '@web-app/services/api-service/favorites-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { FavoritesActions } from './favorites.actions';

@Injectable()
export class FavoritesEffects {
  private readonly actions$ = inject(Actions);
  private readonly favoritesApi = inject(FavoritesApiService);

  loadFavorites$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FavoritesActions.loadFavorites),
      switchMap(({ userId }) =>
        this.favoritesApi.getFavorites(userId).pipe(
          map((response) => FavoritesActions.loadFavoritesSuccess({ response })),
          catchError((error) =>
            of(FavoritesActions.loadFavoritesFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  checkFavorite$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FavoritesActions.checkFavorite),
      switchMap(({ userId, courseId }) =>
        this.favoritesApi.isFavorited(userId, courseId).pipe(
          map((result) => FavoritesActions.checkFavoriteSuccess({ result })),
          catchError((error) =>
            of(FavoritesActions.checkFavoriteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  addFavorite$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FavoritesActions.addFavorite),
      exhaustMap(({ userId, courseId }) =>
        this.favoritesApi.addFavorite(userId, courseId).pipe(
          map((response) => FavoritesActions.addFavoriteSuccess({ response })),
          catchError((error) =>
            of(FavoritesActions.addFavoriteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  removeFavorite$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FavoritesActions.removeFavorite),
      exhaustMap(({ favoriteId }) =>
        this.favoritesApi.removeFavorite(favoriteId).pipe(
          map((response) => FavoritesActions.removeFavoriteSuccess({ response })),
          catchError((error) =>
            of(FavoritesActions.removeFavoriteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  removeFavoriteByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FavoritesActions.removeFavoriteByCourse),
      exhaustMap(({ userId, courseId }) =>
        this.favoritesApi.removeFavoriteByCourse(userId, courseId).pipe(
          map((response) => FavoritesActions.removeFavoriteByCourseSuccess({ response })),
          catchError((error) =>
            of(FavoritesActions.removeFavoriteByCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
