import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { CourseApiResponse, UserRoleOverview } from 'src/app/models/roster.model';
import { ICapabilityMatrix, MyLearningContext, UserRoleSavePayload } from 'src/app/services/api-service/user-role-api.service';

export const UserRoleActions = createActionGroup({
  source: 'User Role',
  events: {
    'Load Overview': props<{ organizationId: string; userId: string }>(),
    'Load Overview Success': props<{ overview: UserRoleOverview | null }>(),
    'Load Overview Failure': props<{ error: string }>(),

    'Load Permissions': props<{ organizationId: string; userId: string }>(),
    'Load Permissions Success': props<{ permissions: string[] }>(),
    'Load Permissions Failure': props<{ error: string }>(),

    'Load My Context': emptyProps(),
    'Load My Context Success': props<{ context: MyLearningContext }>(),
    'Load My Context Failure': props<{ error: string }>(),

    'Become Teacher': emptyProps(),
    'Become Teacher Success': props<{ created: boolean }>(),
    'Become Teacher Failure': props<{ error: string }>(),

    'Load Capability Matrix': emptyProps(),
    'Load Capability Matrix Success': props<{ matrix: ICapabilityMatrix }>(),
    'Load Capability Matrix Failure': props<{ error: string }>(),

    'Save Role': props<{ payload: UserRoleSavePayload }>(),
    'Save Role Success': props<{ response: CourseApiResponse<unknown> }>(),
    'Save Role Failure': props<{ error: string }>(),
  },
});
