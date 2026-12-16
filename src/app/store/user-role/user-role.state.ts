import { UserRoleOverview } from 'src/app/models/roster.model';
import { MyLearningContext } from 'src/app/services/api-service/user-role-api.service';

export const USER_ROLE_FEATURE_KEY = 'userRole';

export interface UserRoleState {
  overview: UserRoleOverview | null;
  permissions: string[];
  myContext: MyLearningContext | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialUserRoleState: UserRoleState = {
  overview: null,
  permissions: [],
  myContext: null,
  loading: false,
  saving: false,
  error: null,
};
