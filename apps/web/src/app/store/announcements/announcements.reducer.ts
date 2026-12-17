import { createReducer, on } from '@ngrx/store';
import { AnnouncementsActions } from './announcements.actions';
import { initialAnnouncementsState } from './announcements.state';

export const announcementsReducer = createReducer(
  initialAnnouncementsState,

  on(AnnouncementsActions.loadAnnouncements, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  on(AnnouncementsActions.loadAnnouncementsSuccess, (state, { announcements }) => ({
    ...state,
    announcements,
    loading: false,
    error: null,
  })),
  on(AnnouncementsActions.loadAnnouncementsFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(
    AnnouncementsActions.createAnnouncement,
    AnnouncementsActions.deleteAnnouncement,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(AnnouncementsActions.createAnnouncementSuccess, (state, { announcement }) => ({
    ...state,
    announcements: [announcement, ...state.announcements],
    saving: false,
    error: null,
  })),
  on(AnnouncementsActions.deleteAnnouncementSuccess, (state, { id }) => ({
    ...state,
    announcements: state.announcements.filter((item) => item.id !== id),
    saving: false,
    error: null,
  })),
  on(
    AnnouncementsActions.createAnnouncementFailure,
    AnnouncementsActions.deleteAnnouncementFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
