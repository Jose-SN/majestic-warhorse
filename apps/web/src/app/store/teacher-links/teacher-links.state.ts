import {
  ConnectionLink,
  DiscoverableTeacher,
} from '@web-app/services/api-service/teacher-links-api.service';

export const TEACHER_LINKS_FEATURE_KEY = 'teacherLinks';

/** Personal (no organization) teacher-student links, from either side. */
export interface TeacherLinksState {
  /** Teachers I asked or study with. */
  teachers: ConnectionLink[];
  /** Students who asked me or study with me. */
  students: ConnectionLink[];
  discoverable: DiscoverableTeacher[];
  /** My own join code once loaded (only independent teachers have one). */
  joinCode: string | null;
  loaded: boolean;
  loading: boolean;
  discovering: boolean;
  /** A request, decision, removal or code change is in flight. */
  submitting: boolean;
  error: string | null;
}

export const initialTeacherLinksState: TeacherLinksState = {
  teachers: [],
  students: [],
  discoverable: [],
  joinCode: null,
  loaded: false,
  loading: false,
  discovering: false,
  submitting: false,
  error: null,
};
