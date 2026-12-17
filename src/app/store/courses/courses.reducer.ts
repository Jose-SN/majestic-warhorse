import { createReducer, on } from '@ngrx/store';
import { CoursesActions } from './courses.actions';
import { initialCoursesState } from './courses.state';

export const coursesReducer = createReducer(
  initialCoursesState,

  on(CoursesActions.loadCourses, CoursesActions.loadStudentCourses, (state) => ({
    ...state,
    loadingCourses: true,
    error: null,
  })),
  on(
    CoursesActions.loadCoursesSuccess,
    CoursesActions.loadStudentCoursesSuccess,
    (state, { courses }) => ({
      ...state,
      courses,
      loadingCourses: false,
      error: null,
    })
  ),
  on(
    CoursesActions.loadCoursesFailure,
    CoursesActions.loadStudentCoursesFailure,
    (state, { error }) => ({
      ...state,
      loadingCourses: false,
      error,
    })
  ),

  on(CoursesActions.saveCourse, CoursesActions.updateCourse, (state) => ({
    ...state,
    savingCourse: true,
    error: null,
  })),
  on(CoursesActions.saveCourseSuccess, CoursesActions.updateCourseSuccess, (state) => ({
    ...state,
    savingCourse: false,
    error: null,
  })),
  on(CoursesActions.saveCourseFailure, CoursesActions.updateCourseFailure, (state, { error }) => ({
    ...state,
    savingCourse: false,
    error,
  })),

  on(CoursesActions.deleteCourse, (state) => ({
    ...state,
    deletingCourse: true,
    error: null,
  })),
  on(CoursesActions.deleteCourseSuccess, (state) => ({
    ...state,
    deletingCourse: false,
    error: null,
  })),
  on(CoursesActions.deleteCourseFailure, (state, { error }) => ({
    ...state,
    deletingCourse: false,
    error,
  })),

  on(CoursesActions.saveCourseStatus, CoursesActions.updateCourseStatus, (state) => ({
    ...state,
    savingStatus: true,
    error: null,
  })),
  // Saving/updating a status changes the list, so mark it stale for the next read.
  on(CoursesActions.saveCourseStatusSuccess, CoursesActions.updateCourseStatusSuccess, (state) => ({
    ...state,
    statusLoaded: false,
    savingStatus: false,
    error: null,
  })),
  on(
    CoursesActions.saveCourseStatusFailure,
    CoursesActions.updateCourseStatusFailure,
    (state, { error }) => ({
      ...state,
      savingStatus: false,
      error,
    })
  ),

  on(CoursesActions.loadCourseStatusList, (state) => ({
    ...state,
    loadingStatus: true,
    error: null,
  })),
  on(CoursesActions.loadCourseStatusListSuccess, (state, { statuses }) => ({
    ...state,
    courseStatusList: statuses,
    statusLoaded: true,
    loadingStatus: false,
    error: null,
  })),
  on(CoursesActions.loadCourseStatusListFailure, (state, { error }) => ({
    ...state,
    loadingStatus: false,
    error,
  }))
);
