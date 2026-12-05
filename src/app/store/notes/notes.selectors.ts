import { createFeatureSelector, createSelector } from '@ngrx/store';
import { NOTES_FEATURE_KEY, NotesState } from './notes.state';

export const selectNotesState = createFeatureSelector<NotesState>(NOTES_FEATURE_KEY);

export const selectAllNotes = createSelector(selectNotesState, (state) => state.notes);

export const selectNotesOnly = createSelector(selectAllNotes, (notes) =>
  notes.filter((note) => note.kind === 'note')
);

export const selectBookmarks = createSelector(selectAllNotes, (notes) =>
  notes.filter((note) => note.kind === 'bookmark')
);

export const selectNotesLoading = createSelector(selectNotesState, (state) => state.loading);
export const selectNotesSaving = createSelector(selectNotesState, (state) => state.saving);
export const selectNotesError = createSelector(selectNotesState, (state) => state.error);
