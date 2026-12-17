import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { CategoryApiService } from '@web-app/services/api-service/category-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { CategoryActions } from './category.actions';

@Injectable()
export class CategoryEffects {
  private readonly actions$ = inject(Actions);
  private readonly categoryApi = inject(CategoryApiService);

  loadCategories$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CategoryActions.loadCategories),
      switchMap(() =>
        this.categoryApi.list().pipe(
          map((categories) => CategoryActions.loadCategoriesSuccess({ categories })),
          catchError((error) =>
            of(CategoryActions.loadCategoriesFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  createCategory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CategoryActions.createCategory),
      exhaustMap(({ name, description }) =>
        this.categoryApi.create(name, description).pipe(
          map((category) => CategoryActions.createCategorySuccess({ category })),
          catchError((error) =>
            of(CategoryActions.createCategoryFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  updateCategory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CategoryActions.updateCategory),
      exhaustMap(({ id, name, description }) =>
        this.categoryApi.update(id, name, description).pipe(
          map((category) => CategoryActions.updateCategorySuccess({ category })),
          catchError((error) =>
            of(CategoryActions.updateCategoryFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteCategory$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CategoryActions.deleteCategory),
      exhaustMap(({ id }) =>
        this.categoryApi.remove(id).pipe(
          map(() => CategoryActions.deleteCategorySuccess({ id })),
          catchError((error) =>
            of(CategoryActions.deleteCategoryFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
