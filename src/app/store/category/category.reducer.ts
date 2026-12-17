import { createReducer, on } from '@ngrx/store';
import { CategoryActions } from './category.actions';
import { initialCategoryState } from './category.state';

export const categoryReducer = createReducer(
  initialCategoryState,

  on(CategoryActions.loadCategories, (state) => ({ ...state, loading: true, error: null })),
  on(CategoryActions.loadCategoriesSuccess, (state, { categories }) => ({
    ...state,
    categories,
    loading: false,
    error: null,
  })),
  on(CategoryActions.loadCategoriesFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(
    CategoryActions.createCategory,
    CategoryActions.updateCategory,
    CategoryActions.deleteCategory,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(CategoryActions.createCategorySuccess, (state, { category }) => ({
    ...state,
    categories: [...state.categories, category].sort((a, b) => a.name.localeCompare(b.name)),
    saving: false,
    error: null,
  })),
  on(CategoryActions.updateCategorySuccess, (state, { category }) => ({
    ...state,
    categories: state.categories
      .map((item) => (item.id === category.id ? category : item))
      .sort((a, b) => a.name.localeCompare(b.name)),
    saving: false,
    error: null,
  })),
  on(CategoryActions.deleteCategorySuccess, (state, { id }) => ({
    ...state,
    categories: state.categories.filter((item) => item.id !== id),
    saving: false,
    error: null,
  })),
  on(
    CategoryActions.createCategoryFailure,
    CategoryActions.updateCategoryFailure,
    CategoryActions.deleteCategoryFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
