import { createActionGroup, props } from '@ngrx/store';
import {
  CourseDiscussionCreatePayload,
  CourseDiscussionRecord,
} from '@shared-services';
import { CourseDiscussionsQuery } from '@web-app/services/api-service/course-discussions-api.service';

export const DiscussionsActions = createActionGroup({
  source: 'Discussions',
  events: {
    'Load Discussions': props<{ query: CourseDiscussionsQuery }>(),
    'Load Discussions Success': props<{ discussions: CourseDiscussionRecord[] }>(),
    'Load Discussions Failure': props<{ error: string }>(),

    'Save Discussion': props<{ payload: CourseDiscussionCreatePayload }>(),
    'Save Discussion Success': props<{ discussion: CourseDiscussionRecord | null }>(),
    'Save Discussion Failure': props<{ error: string }>(),
  },
});
