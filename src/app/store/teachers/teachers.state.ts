import { RosterRow } from 'src/app/models/roster.model';

export const TEACHERS_FEATURE_KEY = 'teachers';

export interface TeachersState {
  teachers: RosterRow[];
  loading: boolean;
  saving: boolean;
  approving: boolean;
  error: string | null;
}

export const initialTeachersState: TeachersState = {
  teachers: [],
  loading: false,
  saving: false,
  approving: false,
  error: null,
};
