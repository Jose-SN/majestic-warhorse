import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import { FavoritesActions } from './favorites.actions';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Entry point for the favorites slice. Mirrors the former `FavoritesApiService`. */
@Injectable({ providedIn: 'root' })
export class FavoritesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getFavorites(userId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      FavoritesActions.loadFavorites({ userId }),
      FavoritesActions.loadFavoritesSuccess.type,
      FavoritesActions.loadFavoritesFailure.type,
      (action) => action['response']
    );
  }

  addFavorite(userId: string, courseId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      FavoritesActions.addFavorite({ userId, courseId }),
      FavoritesActions.addFavoriteSuccess.type,
      FavoritesActions.addFavoriteFailure.type,
      (action) => action['response']
    );
  }

  removeFavorite(favoriteId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      FavoritesActions.removeFavorite({ favoriteId }),
      FavoritesActions.removeFavoriteSuccess.type,
      FavoritesActions.removeFavoriteFailure.type,
      (action) => action['response']
    );
  }

  removeFavoriteByCourse(userId: string, courseId: string): Observable<any> {
    return runAction(
      this.store,
      this.actions$,
      FavoritesActions.removeFavoriteByCourse({ userId, courseId }),
      FavoritesActions.removeFavoriteByCourseSuccess.type,
      FavoritesActions.removeFavoriteByCourseFailure.type,
      (action) => action['response']
    );
  }

  isFavorited(userId: string, courseId: string): Observable<{ favorited: boolean; favoriteId?: string }> {
    return runAction(
      this.store,
      this.actions$,
      FavoritesActions.checkFavorite({ userId, courseId }),
      FavoritesActions.checkFavoriteSuccess.type,
      FavoritesActions.checkFavoriteFailure.type,
      (action) => action['result'] as { favorited: boolean; favoriteId?: string }
    );
  }
}
