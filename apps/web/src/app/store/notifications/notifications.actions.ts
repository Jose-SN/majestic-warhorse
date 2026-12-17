import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { INotification } from '@web-app/services/api-service/notifications-api.service';

export const NotificationsActions = createActionGroup({
  source: 'Notifications',
  events: {
    'Load': props<{ userId: string }>(),
    'Load Success': props<{ notifications: INotification[] }>(),
    'Load Failure': props<{ error: string }>(),

    'Load Unread Count': props<{ userId: string }>(),
    'Load Unread Count Success': props<{ count: number }>(),
    'Load Unread Count Failure': props<{ error: string }>(),

    'Mark Read': props<{ id: string; userId: string }>(),
    'Mark Read Success': props<{ notification: INotification }>(),
    'Mark Read Failure': props<{ error: string }>(),

    'Mark All Read': props<{ userId: string }>(),
    'Mark All Read Success': emptyProps(),
    'Mark All Read Failure': props<{ error: string }>(),
  },
});
