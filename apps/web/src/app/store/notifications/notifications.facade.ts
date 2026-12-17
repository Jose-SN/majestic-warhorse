import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { NotificationsActions } from './notifications.actions';
import {
  selectNotifications,
  selectNotificationsLoading,
  selectUnreadCount,
} from './notifications.selectors';

/** Entry point for the notifications slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class NotificationsFacade {
  private readonly store = inject(Store);

  readonly notifications$ = this.store.select(selectNotifications);
  readonly unreadCount$ = this.store.select(selectUnreadCount);
  readonly loading$ = this.store.select(selectNotificationsLoading);

  load(userId: string): void {
    this.store.dispatch(NotificationsActions.load({ userId }));
  }

  loadUnreadCount(userId: string): void {
    this.store.dispatch(NotificationsActions.loadUnreadCount({ userId }));
  }

  markRead(id: string, userId: string): void {
    this.store.dispatch(NotificationsActions.markRead({ id, userId }));
  }

  markAllRead(userId: string): void {
    this.store.dispatch(NotificationsActions.markAllRead({ userId }));
  }
}
