import { createFeatureSelector, createSelector } from '@ngrx/store';
import { COURSES_FEATURE_KEY, CoursesState } from './courses.state';

export const selectCoursesState = createFeatureSelector<CoursesState>(COURSES_FEATURE_KEY);

export const selectCourses = createSelector(selectCoursesState, (state) => state.courses);
export const selectCourseStatusList = createSelector(
  selectCoursesState,
  (state) => state.courseStatusList
);
export const selectCourseStatusLoaded = createSelector(
  selectCoursesState,
  (state) => state.statusLoaded
);
export const selectLoadingCourses = createSelector(
  selectCoursesState,
  (state) => state.loadingCourses
);
export const selectCoursesError = createSelector(selectCoursesState, (state) => state.error);
