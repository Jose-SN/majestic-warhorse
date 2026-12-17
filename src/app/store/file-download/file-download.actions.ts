import { createActionGroup, emptyProps, props } from '@ngrx/store';

export const FileDownloadActions = createActionGroup({
  source: 'File Download',
  events: {
    // The blob + DOM save happen inside the effect, so no non-serializable
    // payload (Blob / HttpResponse) ever travels through an action.
    'Download File': props<{ url: string; fileName: string; courseId?: string }>(),
    'Download File Success': emptyProps(),
    'Download File Failure': props<{ error: string }>(),
  },
});
