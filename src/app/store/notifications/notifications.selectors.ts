import { createFeatureSelector, createSelector } from '@ngrx/store';
import { NOTIFICATIONS_FEATURE_KEY, NotificationsState } from './notifications.state';

export const selectNotificationsState =
  createFeatureSelector<NotificationsState>(NOTIFICATIONS_FEATURE_KEY);

export const selectNotifications = createSelector(
  selectNotificationsState,
  (state) => state.notifications
);

export const selectUnreadCount = createSelector(
  selectNotificationsState,
  (state) => state.unreadCount
);

export const selectNotificationsLoading = createSelector(
  selectNotificationsState,
  (state) => state.loading
);
