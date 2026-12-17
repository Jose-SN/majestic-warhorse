import { INotification } from '@web-app/services/api-service/notifications-api.service';

export const NOTIFICATIONS_FEATURE_KEY = 'notifications';

export interface NotificationsState {
  notifications: INotification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
}

export const initialNotificationsState: NotificationsState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
};
