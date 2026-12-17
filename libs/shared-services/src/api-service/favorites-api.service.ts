import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError } from 'rxjs';
import { injectEnvironment, handleHttpError } from '@shared-services';

export interface Favorite {
  id?: string;
  userId: string;
  courseId: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root',
})
export class FavoritesApiService {
  private readonly environment = injectEnvironment();
  private _apiUrl: string = this.environment.majesticWarhorseApi;

  constructor(
    private http: HttpClient
  ) {}

  /** Get all favorites for the current user */
  getFavorites(userId: string) {
    return this.http
      .get<any>(`${this._apiUrl}favorites/get?userId=${userId}`)
      .pipe(catchError(handleHttpError));
  }

  /** Add a course to favorites */
  addFavorite(userId: string, courseId: string) {
    const params = new URLSearchParams({ user_id: userId, courseId });
    return this.http
      .post<any>(`${this._apiUrl}favorites/save?${params}`, { userId, courseId })
      .pipe(catchError(handleHttpError));
  }

  /** Remove a course from favorites */
  removeFavorite(favoriteId: string) {
    return this.http
      .delete<any>(`${this._apiUrl}favorites/delete/${favoriteId}`)
      .pipe(catchError(handleHttpError));
  }

  /** Remove by user and course (alternative delete) */
  removeFavoriteByCourse(userId: string, courseId: string) {
    return this.http
      .delete<any>(`${this._apiUrl}favorites/delete?userId=${userId}&courseId=${courseId}`)
      .pipe(catchError(handleHttpError));
  }

  /** Check if a course is favorited */
  isFavorited(userId: string, courseId: string) {
    return this.http
      .get<{ favorited: boolean; favoriteId?: string }>(
        `${this._apiUrl}favorites/check?userId=${userId}&courseId=${courseId}`
      )
      .pipe(catchError(handleHttpError));
  }
}
