import { createActionGroup, props } from '@ngrx/store';
import { CourseApiResponse, PaginatedResponse, RosterRow } from 'src/app/models/roster.model';
import { StudentListParams, StudentSavePayload } from 'src/app/services/api-service/students-api.service';

export const StudentsActions = createActionGroup({
  source: 'Students',
  events: {
    'Load Students': props<{ params: StudentListParams }>(),
    'Load Students Success': props<{ key: string; response: PaginatedResponse<RosterRow> }>(),
    'Load Students Failure': props<{ error: string }>(),

    'Save Student': props<{ payload: StudentSavePayload }>(),
    'Save Student Success': props<{ response: CourseApiResponse<RosterRow> }>(),
    'Save Student Failure': props<{ error: string }>(),

    'Approve Student': props<{ rosterRowId: string; status: string }>(),
    'Approve Student Success': props<{ response: CourseApiResponse<RosterRow> }>(),
    'Approve Student Failure': props<{ error: string }>(),

    'Approve Students Bulk': props<{ ids: string[]; status: string }>(),
    'Approve Students Bulk Success': props<{ response: CourseApiResponse<unknown> }>(),
    'Approve Students Bulk Failure': props<{ error: string }>(),
  },
});
