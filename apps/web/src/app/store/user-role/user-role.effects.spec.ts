import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, of, throwError } from 'rxjs';
import {
  MyLearningContext,
  UserRoleApiService,
} from '@web-app/services/api-service/user-role-api.service';
import { UserRoleActions } from './user-role.actions';
import { UserRoleEffects } from './user-role.effects';

describe('UserRoleEffects (learning context)', () => {
  let actions$: Observable<unknown>;
  let api: MockedObject<UserRoleApiService>;
  let effects: UserRoleEffects;

  const context: MyLearningContext = {
    user_id: 'u1',
    mode: 'organization',
    organization_id: 'org-1',
    role_codes: ['student'],
    permissions: ['course.enroll'],
  };

  beforeEach(() => {
    api = {
      getMyContext: vi.fn().mockName('UserRoleApiService.getMyContext'),
      becomeTeacher: vi.fn().mockName('UserRoleApiService.becomeTeacher'),
    } as unknown as typeof api;
    TestBed.configureTestingModule({
      providers: [
        UserRoleEffects,
        provideMockActions(() => actions$),
        { provide: UserRoleApiService, useValue: api },
      ],
    });
    effects = TestBed.inject(UserRoleEffects);
  });

  it('loads the context', async () => {
    api.getMyContext.mockReturnValue(of(context));
    actions$ = of(UserRoleActions.loadMyContext());

    effects.loadMyContext$.subscribe((action) => {
      expect(action).toEqual(UserRoleActions.loadMyContextSuccess({ context }));
    });
  });

  it('reports a context failure', async () => {
    api.getMyContext.mockReturnValue(throwError(() => new Error('boom')));
    actions$ = of(UserRoleActions.loadMyContext());

    effects.loadMyContext$.subscribe((action) => {
      expect(action.type).toBe(UserRoleActions.loadMyContextFailure.type);
    });
  });

  it('becomes a teacher and passes on whether a role was created', async () => {
    api.becomeTeacher.mockReturnValue(of({ created: false }));
    actions$ = of(UserRoleActions.becomeTeacher());

    effects.becomeTeacher$.subscribe((action) => {
      expect(action).toEqual(UserRoleActions.becomeTeacherSuccess({ created: false }));
    });
  });
});
