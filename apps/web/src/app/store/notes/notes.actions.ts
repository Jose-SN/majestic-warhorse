import { createActionGroup, props } from '@ngrx/store';
import { ILessonNote, LessonNoteKind } from '@web-app/services/api-service/notes-api.service';

export const NotesActions = createActionGroup({
  source: 'Notes',
  events: {
    'Load Notes': props<{ userId: string; courseId: string }>(),
    'Load Notes Success': props<{ notes: ILessonNote[] }>(),
    'Load Notes Failure': props<{ error: string }>(),

    'Create Note': props<{
      userId: string;
      courseId: string;
      fileId?: string | null;
      kind: LessonNoteKind;
      content?: string | null;
      positionSeconds?: number | null;
    }>(),
    'Create Note Success': props<{ note: ILessonNote }>(),
    'Create Note Failure': props<{ error: string }>(),

    'Update Note': props<{ id: string; content: string }>(),
    'Update Note Success': props<{ note: ILessonNote }>(),
    'Update Note Failure': props<{ error: string }>(),

    'Delete Note': props<{ id: string }>(),
    'Delete Note Success': props<{ id: string }>(),
    'Delete Note Failure': props<{ error: string }>(),
  },
});
