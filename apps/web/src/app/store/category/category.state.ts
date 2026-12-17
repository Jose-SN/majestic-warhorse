import { ICategory } from '@web-app/services/api-service/category-api.service';

export const CATEGORY_FEATURE_KEY = 'category';

export interface CategoryState {
  categories: ICategory[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialCategoryState: CategoryState = {
  categories: [],
  loading: false,
  saving: false,
  error: null,
};
