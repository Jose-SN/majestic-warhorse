import { createActionGroup, props } from '@ngrx/store';
import { IAnnouncement } from '@web-app/services/api-service/announcements-api.service';

export const AnnouncementsActions = createActionGroup({
  source: 'Announcements',
  events: {
    'Load Announcements': props<{ courseId: string }>(),
    'Load Announcements Success': props<{ announcements: IAnnouncement[] }>(),
    'Load Announcements Failure': props<{ error: string }>(),

    'Create Announcement': props<{
      courseId: string;
      createdBy: string;
      title: string;
      body: string;
    }>(),
    'Create Announcement Success': props<{ announcement: IAnnouncement }>(),
    'Create Announcement Failure': props<{ error: string }>(),

    'Delete Announcement': props<{ id: string }>(),
    'Delete Announcement Success': props<{ id: string }>(),
    'Delete Announcement Failure': props<{ error: string }>(),
  },
});
