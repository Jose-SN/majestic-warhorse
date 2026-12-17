import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { NotesApiService } from '@web-app/services/api-service/notes-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { NotesActions } from './notes.actions';

@Injectable()
export class NotesEffects {
  private readonly actions$ = inject(Actions);
  private readonly notesApi = inject(NotesApiService);

  loadNotes$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotesActions.loadNotes),
      switchMap(({ userId, courseId }) =>
        this.notesApi.getNotes(userId, courseId).pipe(
          map((notes) => NotesActions.loadNotesSuccess({ notes })),
          catchError((error) =>
            of(NotesActions.loadNotesFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  createNote$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotesActions.createNote),
      exhaustMap((payload) =>
        this.notesApi
          .createNote({
            userId: payload.userId,
            courseId: payload.courseId,
            fileId: payload.fileId,
            kind: payload.kind,
            content: payload.content,
            positionSeconds: payload.positionSeconds,
          })
          .pipe(
            map((note) => NotesActions.createNoteSuccess({ note })),
            catchError((error) =>
              of(NotesActions.createNoteFailure({ error: getErrorMessage(error) }))
            )
          )
      )
    )
  );

  updateNote$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotesActions.updateNote),
      exhaustMap(({ id, content }) =>
        this.notesApi.updateNote(id, content).pipe(
          map((note) => NotesActions.updateNoteSuccess({ note })),
          catchError((error) =>
            of(NotesActions.updateNoteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteNote$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotesActions.deleteNote),
      exhaustMap(({ id }) =>
        this.notesApi.deleteNote(id).pipe(
          map(() => NotesActions.deleteNoteSuccess({ id })),
          catchError((error) =>
            of(NotesActions.deleteNoteFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
