import { createFeatureSelector, createSelector } from '@ngrx/store';
import { rosterKey } from '@web-app/store/shared/roster.util';
import { TEACHERS_FEATURE_KEY, TeachersState } from './teachers.state';

export const selectTeachersState = createFeatureSelector<TeachersState>(TEACHERS_FEATURE_KEY);

/** Teacher rows for one organization + status filter. */
export const selectTeachersBy = (organizationId: string, status: string) =>
  createSelector(selectTeachersState, (state) => state.rowsByKey[rosterKey(organizationId, status)] ?? []);

/** Whether that organization + status set has already been loaded into the store. */
export const selectTeachersLoaded = (organizationId: string, status: string) =>
  createSelector(selectTeachersState, (state) =>
    state.loadedKeys.includes(rosterKey(organizationId, status))
  );

export const selectTeachersLoading = createSelector(selectTeachersState, (state) => state.loading);
export const selectTeachersError = createSelector(selectTeachersState, (state) => state.error);
