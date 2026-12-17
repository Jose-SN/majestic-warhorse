import { createFeatureSelector, createSelector } from '@ngrx/store';
import { ANNOUNCEMENTS_FEATURE_KEY, AnnouncementsState } from './announcements.state';

export const selectAnnouncementsState =
  createFeatureSelector<AnnouncementsState>(ANNOUNCEMENTS_FEATURE_KEY);

export const selectAnnouncements = createSelector(
  selectAnnouncementsState,
  (state) => state.announcements
);

export const selectAnnouncementsLoading = createSelector(
  selectAnnouncementsState,
  (state) => state.loading
);

export const selectAnnouncementsError = createSelector(
  selectAnnouncementsState,
  (state) => state.error
);
