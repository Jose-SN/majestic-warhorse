import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TEACHERS_FEATURE_KEY, TeachersState } from './teachers.state';

export const selectTeachersState = createFeatureSelector<TeachersState>(TEACHERS_FEATURE_KEY);

export const selectTeachers = createSelector(selectTeachersState, (state) => state.teachers);
export const selectTeachersLoading = createSelector(selectTeachersState, (state) => state.loading);
export const selectTeachersError = createSelector(selectTeachersState, (state) => state.error);
