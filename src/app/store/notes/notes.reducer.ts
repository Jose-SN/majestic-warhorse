import { createReducer, on } from '@ngrx/store';
import { NotesActions } from './notes.actions';
import { initialNotesState } from './notes.state';

export const notesReducer = createReducer(
  initialNotesState,

  on(NotesActions.loadNotes, (state) => ({ ...state, loading: true, error: null })),
  on(NotesActions.loadNotesSuccess, (state, { notes }) => ({
    ...state,
    notes,
    loading: false,
    error: null,
  })),
  on(NotesActions.loadNotesFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),

  on(
    NotesActions.createNote,
    NotesActions.updateNote,
    NotesActions.deleteNote,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(NotesActions.createNoteSuccess, (state, { note }) => ({
    ...state,
    notes: [note, ...state.notes],
    saving: false,
    error: null,
  })),
  on(NotesActions.updateNoteSuccess, (state, { note }) => ({
    ...state,
    notes: state.notes.map((item) => (item.id === note.id ? note : item)),
    saving: false,
    error: null,
  })),
  on(NotesActions.deleteNoteSuccess, (state, { id }) => ({
    ...state,
    notes: state.notes.filter((item) => item.id !== id),
    saving: false,
    error: null,
  })),
  on(
    NotesActions.createNoteFailure,
    NotesActions.updateNoteFailure,
    NotesActions.deleteNoteFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
