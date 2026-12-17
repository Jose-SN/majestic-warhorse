import { ILessonNote } from '@web-app/services/api-service/notes-api.service';

export const NOTES_FEATURE_KEY = 'notes';

export interface NotesState {
  notes: ILessonNote[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialNotesState: NotesState = {
  notes: [],
  loading: false,
  saving: false,
  error: null,
};
