import { RosterRow } from 'src/app/models/roster.model';

export const STUDENTS_FEATURE_KEY = 'students';

export interface StudentsState {
  students: RosterRow[];
  loading: boolean;
  saving: boolean;
  approving: boolean;
  error: string | null;
}

export const initialStudentsState: StudentsState = {
  students: [],
  loading: false,
  saving: false,
  approving: false,
  error: null,
};
