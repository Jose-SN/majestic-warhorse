import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { AnnouncementsActions } from './announcements.actions';
import {
  selectAnnouncements,
  selectAnnouncementsError,
  selectAnnouncementsLoading,
} from './announcements.selectors';

/** Entry point for the announcements slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class AnnouncementsFacade {
  private readonly store = inject(Store);

  readonly announcements$ = this.store.select(selectAnnouncements);
  readonly loading$ = this.store.select(selectAnnouncementsLoading);
  readonly error$ = this.store.select(selectAnnouncementsError);

  load(courseId: string): void {
    this.store.dispatch(AnnouncementsActions.loadAnnouncements({ courseId }));
  }

  create(courseId: string, createdBy: string, title: string, body: string): void {
    this.store.dispatch(
      AnnouncementsActions.createAnnouncement({ courseId, createdBy, title, body })
    );
  }

  remove(id: string): void {
    this.store.dispatch(AnnouncementsActions.deleteAnnouncement({ id }));
  }
}
