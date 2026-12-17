import { createFeatureSelector, createSelector } from '@ngrx/store';
import { rosterKey } from '@web-app/store/shared/roster.util';
import { STUDENTS_FEATURE_KEY, StudentsState } from './students.state';

export const selectStudentsState = createFeatureSelector<StudentsState>(STUDENTS_FEATURE_KEY);

/** Student rows for one organization + status filter. */
export const selectStudentsBy = (organizationId: string, status: string) =>
  createSelector(selectStudentsState, (state) => state.rowsByKey[rosterKey(organizationId, status)] ?? []);

/** Whether that organization + status set has already been loaded into the store. */
export const selectStudentsLoaded = (organizationId: string, status: string) =>
  createSelector(selectStudentsState, (state) =>
    state.loadedKeys.includes(rosterKey(organizationId, status))
  );

export const selectStudentsLoading = createSelector(selectStudentsState, (state) => state.loading);
export const selectStudentsError = createSelector(selectStudentsState, (state) => state.error);
