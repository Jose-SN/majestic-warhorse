import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { LessonNoteKind } from '@web-app/services/api-service/notes-api.service';
import { NotesActions } from './notes.actions';
import {
  selectAllNotes,
  selectBookmarks,
  selectNotesError,
  selectNotesLoading,
  selectNotesOnly,
  selectNotesSaving,
} from './notes.selectors';

/** Entry point for the notes slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class NotesFacade {
  private readonly store = inject(Store);

  readonly notes$ = this.store.select(selectNotesOnly);
  readonly bookmarks$ = this.store.select(selectBookmarks);
  readonly all$ = this.store.select(selectAllNotes);
  readonly loading$ = this.store.select(selectNotesLoading);
  readonly saving$ = this.store.select(selectNotesSaving);
  readonly error$ = this.store.select(selectNotesError);

  load(userId: string, courseId: string): void {
    this.store.dispatch(NotesActions.loadNotes({ userId, courseId }));
  }

  create(payload: {
    userId: string;
    courseId: string;
    fileId?: string | null;
    kind: LessonNoteKind;
    content?: string | null;
    positionSeconds?: number | null;
  }): void {
    this.store.dispatch(NotesActions.createNote(payload));
  }

  update(id: string, content: string): void {
    this.store.dispatch(NotesActions.updateNote({ id, content }));
  }

  remove(id: string): void {
    this.store.dispatch(NotesActions.deleteNote({ id }));
  }
}
