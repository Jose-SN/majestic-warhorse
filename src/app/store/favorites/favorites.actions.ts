import { createActionGroup, props } from '@ngrx/store';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const FavoritesActions = createActionGroup({
  source: 'Favorites',
  events: {
    'Load Favorites': props<{ userId: string }>(),
    'Load Favorites Success': props<{ response: any }>(),
    'Load Favorites Failure': props<{ error: string }>(),

    'Add Favorite': props<{ userId: string; courseId: string }>(),
    'Add Favorite Success': props<{ response: any }>(),
    'Add Favorite Failure': props<{ error: string }>(),

    'Remove Favorite': props<{ favoriteId: string }>(),
    'Remove Favorite Success': props<{ response: any }>(),
    'Remove Favorite Failure': props<{ error: string }>(),

    'Remove Favorite By Course': props<{ userId: string; courseId: string }>(),
    'Remove Favorite By Course Success': props<{ response: any }>(),
    'Remove Favorite By Course Failure': props<{ error: string }>(),

    'Check Favorite': props<{ userId: string; courseId: string }>(),
    'Check Favorite Success': props<{ result: { favorited: boolean; favoriteId?: string } }>(),
    'Check Favorite Failure': props<{ error: string }>(),
  },
});
