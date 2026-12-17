import { RosterRow } from 'src/app/models/roster.model';

export const STUDENTS_FEATURE_KEY = 'students';

/**
 * Student roster rows are keyed by organization + status (see `rosterKey`) so
 * that, for example, the active list and the pending-approval list can both live
 * in the store without overwriting each other, and switching organization never
 * returns another org's rows. `loadedKeys` tracks which sets have been fetched,
 * so a repeat request is served from the store.
 */
export interface StudentsState {
  rowsByKey: Record<string, RosterRow[]>;
  loadedKeys: string[];
  loading: boolean;
  saving: boolean;
  approving: boolean;
  error: string | null;
}

export const initialStudentsState: StudentsState = {
  rowsByKey: {},
  loadedKeys: [],
  loading: false,
  saving: false,
  approving: false,
  error: null,
};
