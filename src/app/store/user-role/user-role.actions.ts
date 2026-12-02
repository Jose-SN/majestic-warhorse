import { createActionGroup, props } from '@ngrx/store';
import { CourseApiResponse, UserRoleOverview } from 'src/app/models/roster.model';
import { UserRoleSavePayload } from 'src/app/services/api-service/user-role-api.service';

export const UserRoleActions = createActionGroup({
  source: 'User Role',
  events: {
    'Load Overview': props<{ organizationId: string; userId: string }>(),
    'Load Overview Success': props<{ overview: UserRoleOverview | null }>(),
    'Load Overview Failure': props<{ error: string }>(),

    'Load Permissions': props<{ organizationId: string; userId: string }>(),
    'Load Permissions Success': props<{ permissions: string[] }>(),
    'Load Permissions Failure': props<{ error: string }>(),

    'Save Role': props<{ payload: UserRoleSavePayload }>(),
    'Save Role Success': props<{ response: CourseApiResponse<unknown> }>(),
    'Save Role Failure': props<{ error: string }>(),
  },
});
