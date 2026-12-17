import { createActionGroup, props } from '@ngrx/store';
import { CourseApiResponse, PaginatedResponse, RosterRow } from '@shared-services';
import { TeacherListParams, TeacherSavePayload } from '@web-app/services/api-service/teachers-api.service';

export const TeachersActions = createActionGroup({
  source: 'Teachers',
  events: {
    'Load Teachers': props<{ params: TeacherListParams }>(),
    'Load Teachers Success': props<{ key: string; response: PaginatedResponse<RosterRow> }>(),
    'Load Teachers Failure': props<{ error: string }>(),

    'Save Teacher': props<{ payload: TeacherSavePayload }>(),
    'Save Teacher Success': props<{ response: CourseApiResponse<RosterRow> }>(),
    'Save Teacher Failure': props<{ error: string }>(),

    'Approve Teacher': props<{ rosterRowId: string; status: string }>(),
    'Approve Teacher Success': props<{ response: CourseApiResponse<RosterRow> }>(),
    'Approve Teacher Failure': props<{ error: string }>(),

    'Approve Teachers Bulk': props<{ ids: string[]; status: string }>(),
    'Approve Teachers Bulk Success': props<{ response: CourseApiResponse<unknown> }>(),
    'Approve Teachers Bulk Failure': props<{ error: string }>(),
  },
});
