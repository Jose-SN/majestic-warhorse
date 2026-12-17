import { createFeatureSelector, createSelector } from '@ngrx/store';
import { CATEGORY_FEATURE_KEY, CategoryState } from './category.state';

export const selectCategoryState = createFeatureSelector<CategoryState>(CATEGORY_FEATURE_KEY);

export const selectCategories = createSelector(selectCategoryState, (state) => state.categories);

export const selectCategoryLoading = createSelector(
  selectCategoryState,
  (state) => state.loading
);

export const selectCategorySaving = createSelector(selectCategoryState, (state) => state.saving);

export const selectCategoryError = createSelector(selectCategoryState, (state) => state.error);
