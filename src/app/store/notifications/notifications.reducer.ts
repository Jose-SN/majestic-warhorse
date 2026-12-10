import { createReducer, on } from '@ngrx/store';
import { NotificationsActions } from './notifications.actions';
import { initialNotificationsState } from './notifications.state';

export const notificationsReducer = createReducer(
  initialNotificationsState,

  on(NotificationsActions.load, (state) => ({ ...state, loading: true, error: null })),
  on(NotificationsActions.loadSuccess, (state, { notifications }) => ({
    ...state,
    notifications,
    unreadCount: notifications.filter((n) => !n.readAt).length,
    loading: false,
    error: null,
  })),
  on(NotificationsActions.loadFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(NotificationsActions.loadUnreadCountSuccess, (state, { count }) => ({
    ...state,
    unreadCount: count,
  })),

  on(NotificationsActions.markReadSuccess, (state, { notification }) => {
    const notifications = state.notifications.map((n) =>
      n.id === notification.id ? notification : n
    );
    return {
      ...state,
      notifications,
      unreadCount: notifications.filter((n) => !n.readAt).length,
    };
  }),

  on(NotificationsActions.markAllReadSuccess, (state) => {
    const now = new Date().toISOString();
    return {
      ...state,
      notifications: state.notifications.map((n) => (n.readAt ? n : { ...n, readAt: now })),
      unreadCount: 0,
    };
  }),

  on(
    NotificationsActions.loadUnreadCountFailure,
    NotificationsActions.markReadFailure,
    NotificationsActions.markAllReadFailure,
    (state, { error }) => ({ ...state, error })
  )
);
