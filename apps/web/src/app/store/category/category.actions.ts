import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { ICategory } from '@web-app/services/api-service/category-api.service';

export const CategoryActions = createActionGroup({
  source: 'Category',
  events: {
    'Load Categories': emptyProps(),
    'Load Categories Success': props<{ categories: ICategory[] }>(),
    'Load Categories Failure': props<{ error: string }>(),

    'Create Category': props<{ name: string; description?: string | null }>(),
    'Create Category Success': props<{ category: ICategory }>(),
    'Create Category Failure': props<{ error: string }>(),

    'Update Category': props<{ id: string; name: string; description?: string | null }>(),
    'Update Category Success': props<{ category: ICategory }>(),
    'Update Category Failure': props<{ error: string }>(),

    'Delete Category': props<{ id: string }>(),
    'Delete Category Success': props<{ id: string }>(),
    'Delete Category Failure': props<{ error: string }>(),
  },
});
