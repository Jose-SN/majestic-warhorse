import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import { ICategory } from '@web-app/services/api-service/category-api.service';
import { CategoryActions } from './category.actions';
import {
  selectCategories,
  selectCategoryError,
  selectCategoryLoading,
  selectCategorySaving,
} from './category.selectors';

/** Entry point for the category slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class CategoryFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly categories$ = this.store.select(selectCategories);
  readonly loading$ = this.store.select(selectCategoryLoading);
  readonly saving$ = this.store.select(selectCategorySaving);
  readonly error$ = this.store.select(selectCategoryError);

  /** Dispatch a load of the organization's categories into the store. */
  load(): void {
    this.store.dispatch(CategoryActions.loadCategories());
  }

  /** One-shot: create a category. */
  create(name: string, description?: string | null): Observable<ICategory> {
    return runAction(
      this.store,
      this.actions$,
      CategoryActions.createCategory({ name, description }),
      CategoryActions.createCategorySuccess.type,
      CategoryActions.createCategoryFailure.type,
      (action) => action['category'] as ICategory
    );
  }

  /** One-shot: rename / re-describe a category. */
  update(id: string, name: string, description?: string | null): Observable<ICategory> {
    return runAction(
      this.store,
      this.actions$,
      CategoryActions.updateCategory({ id, name, description }),
      CategoryActions.updateCategorySuccess.type,
      CategoryActions.updateCategoryFailure.type,
      (action) => action['category'] as ICategory
    );
  }

  /** One-shot: delete a category. */
  remove(id: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      CategoryActions.deleteCategory({ id }),
      CategoryActions.deleteCategorySuccess.type,
      CategoryActions.deleteCategoryFailure.type,
      (action) => action['id'] as string
    );
  }
}
