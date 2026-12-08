import { CourseDiscussionRecord } from 'src/app/pages/course-details/model/course-discussion.model';

export const DISCUSSIONS_FEATURE_KEY = 'discussions';

export interface DiscussionsState {
  discussions: CourseDiscussionRecord[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialDiscussionsState: DiscussionsState = {
  discussions: [],
  loading: false,
  saving: false,
  error: null,
};
