export const TEACHER_STUDENT_MAP_FEATURE_KEY = 'teacherStudentMap';

/** A teacher↔student relationship row as returned by `teacher-students/get`. */
export interface TeacherStudentRelationship {
  [key: string]: unknown;
}

/**
 * The full set of teacher↔student relationships. It is a single global list
 * (no params), so one `loaded` flag is enough to serve repeat reads from the
 * store instead of re-fetching.
 */
export interface TeacherStudentMapState {
  relationships: TeacherStudentRelationship[];
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

export const initialTeacherStudentMapState: TeacherStudentMapState = {
  relationships: [],
  loaded: false,
  loading: false,
  error: null,
};
