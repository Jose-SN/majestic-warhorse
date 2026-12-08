import { ICourseStatus } from 'src/app/pages/course-details/model/course-status';
import { ICourseList } from 'src/app/pages/courses/modal/course-list';

export const COURSES_FEATURE_KEY = 'courses';

export interface CoursesState {
  courses: ICourseList[];
  courseStatusList: ICourseStatus[];
  loadingCourses: boolean;
  loadingStatus: boolean;
  savingCourse: boolean;
  deletingCourse: boolean;
  savingStatus: boolean;
  error: string | null;
}

export const initialCoursesState: CoursesState = {
  courses: [],
  courseStatusList: [],
  loadingCourses: false,
  loadingStatus: false,
  savingCourse: false,
  deletingCourse: false,
  savingStatus: false,
  error: null,
};
