import { IAnnouncement } from '@web-app/services/api-service/announcements-api.service';

export const ANNOUNCEMENTS_FEATURE_KEY = 'announcements';

export interface AnnouncementsState {
  announcements: IAnnouncement[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialAnnouncementsState: AnnouncementsState = {
  announcements: [],
  loading: false,
  saving: false,
  error: null,
};
