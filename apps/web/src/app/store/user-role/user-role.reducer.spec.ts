import { MyLearningContext } from '@web-app/services/api-service/user-role-api.service';
import { UserRoleActions } from './user-role.actions';
import { userRoleReducer } from './user-role.reducer';
import { initialUserRoleState } from './user-role.state';

describe('userRoleReducer (learning context)', () => {
  const context: MyLearningContext = {
    user_id: 'u1',
    mode: 'personal',
    organization_id: null,
    role_codes: ['teacher'],
    permissions: ['course.view_public', 'course.create'],
  };

  it('stores the context and its permissions on success', () => {
    const state = userRoleReducer(
      initialUserRoleState,
      UserRoleActions.loadMyContextSuccess({ context })
    );

    expect(state.myContext).toEqual(context);
    expect(state.permissions).toEqual(context.permissions);
    expect(state.loading).toBe(false);
  });

  it('records the error when the context fails to load', () => {
    const loading = userRoleReducer(initialUserRoleState, UserRoleActions.loadMyContext());
    expect(loading.loading).toBe(true);

    const failed = userRoleReducer(
      loading,
      UserRoleActions.loadMyContextFailure({ error: 'nope' })
    );
    expect(failed.loading).toBe(false);
    expect(failed.error).toBe('nope');
  });

  it('tracks saving while becoming a teacher', () => {
    const saving = userRoleReducer(initialUserRoleState, UserRoleActions.becomeTeacher());
    expect(saving.saving).toBe(true);

    const done = userRoleReducer(saving, UserRoleActions.becomeTeacherSuccess({ created: true }));
    expect(done.saving).toBe(false);

    const failed = userRoleReducer(saving, UserRoleActions.becomeTeacherFailure({ error: 'x' }));
    expect(failed.saving).toBe(false);
    expect(failed.error).toBe('x');
  });
});
