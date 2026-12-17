import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  Connections,
  DiscoverableTeacher,
  JoinCodeOwner,
  TeacherLinkTarget,
} from '@web-app/services/api-service/teacher-links-api.service';

export const TeacherLinksActions = createActionGroup({
  source: 'Teacher Links',
  events: {
    'Load Connections': emptyProps(),
    'Load Connections Success': props<{ connections: Connections }>(),
    'Load Connections Failure': props<{ error: string }>(),

    'Discover Teachers': props<{ query: string }>(),
    'Discover Teachers Success': props<{ teachers: DiscoverableTeacher[] }>(),
    'Discover Teachers Failure': props<{ error: string }>(),

    'Request Link': props<{ target: TeacherLinkTarget }>(),
    'Request Link Success': props<{ created: boolean }>(),
    'Request Link Failure': props<{ error: string }>(),

    'Decide Request': props<{ linkId: string; decision: 'approve' | 'reject' }>(),
    'Decide Request Success': props<{ linkId: string; decision: 'approve' | 'reject' }>(),
    'Decide Request Failure': props<{ error: string }>(),

    'Remove Link': props<{ linkId: string }>(),
    'Remove Link Success': props<{ linkId: string }>(),
    'Remove Link Failure': props<{ error: string }>(),

    'Load Join Code': emptyProps(),
    'Rotate Join Code': emptyProps(),
    'Join Code Success': props<{ code: string }>(),
    'Join Code Failure': props<{ error: string }>(),

    'Resolve Join Code': props<{ code: string }>(),
    'Resolve Join Code Success': props<{ owner: JoinCodeOwner }>(),
    'Resolve Join Code Failure': props<{ error: string }>(),

    /** Forget everything (logout, or switching context). */
    Reset: emptyProps(),
  },
});
