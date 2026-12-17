import { UserRoleOverview } from 'src/app/models/roster.model';

export const USER_ROLE_FEATURE_KEY = 'userRole';

export interface UserRoleState {
  overview: UserRoleOverview | null;
  permissions: string[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialUserRoleState: UserRoleState = {
  overview: null,
  permissions: [],
  loading: false,
  saving: false,
  error: null,
};
