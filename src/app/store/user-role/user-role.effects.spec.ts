import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Observable, of, throwError } from 'rxjs';
import {
  MyLearningContext,
  UserRoleApiService,
} from 'src/app/services/api-service/user-role-api.service';
import { UserRoleActions } from './user-role.actions';
import { UserRoleEffects } from './user-role.effects';

describe('UserRoleEffects (learning context)', () => {
  let actions$: Observable<unknown>;
  let api: jasmine.SpyObj<UserRoleApiService>;
  let effects: UserRoleEffects;

  const context: MyLearningContext = {
    user_id: 'u1',
    mode: 'organization',
    organization_id: 'org-1',
    role_codes: ['student'],
    permissions: ['course.enroll'],
  };

  beforeEach(() => {
    api = jasmine.createSpyObj<UserRoleApiService>('UserRoleApiService', [
      'getMyContext',
      'becomeTeacher',
    ]);
    TestBed.configureTestingModule({
      providers: [
        UserRoleEffects,
        provideMockActions(() => actions$),
        { provide: UserRoleApiService, useValue: api },
      ],
    });
    effects = TestBed.inject(UserRoleEffects);
  });

  it('loads the context', (done) => {
    api.getMyContext.and.returnValue(of(context));
    actions$ = of(UserRoleActions.loadMyContext());

    effects.loadMyContext$.subscribe((action) => {
      expect(action).toEqual(UserRoleActions.loadMyContextSuccess({ context }));
      done();
    });
  });

  it('reports a context failure', (done) => {
    api.getMyContext.and.returnValue(throwError(() => new Error('boom')));
    actions$ = of(UserRoleActions.loadMyContext());

    effects.loadMyContext$.subscribe((action) => {
      expect(action.type).toBe(UserRoleActions.loadMyContextFailure.type);
      done();
    });
  });

  it('becomes a teacher and passes on whether a role was created', (done) => {
    api.becomeTeacher.and.returnValue(of({ created: false }));
    actions$ = of(UserRoleActions.becomeTeacher());

    effects.becomeTeacher$.subscribe((action) => {
      expect(action).toEqual(UserRoleActions.becomeTeacherSuccess({ created: false }));
      done();
    });
  });
});
