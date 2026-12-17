import { createActionGroup, props } from '@ngrx/store';
import {
  CourseDiscussionCreatePayload,
  CourseDiscussionRecord,
} from 'src/app/pages/course-details/model/course-discussion.model';
import { CourseDiscussionsQuery } from 'src/app/services/api-service/course-discussions-api.service';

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
