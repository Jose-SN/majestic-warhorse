import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AssignTeacherService } from '@shared-services/core/assign-teacher.service';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { UserModel } from '@shared-services';
import { MyLearningContext } from '@shared-services/api-service/user-role-api.service';
import { RosterRegistrationService } from '@shared-services/api-service/roster-registration.service';
import { AppDataBootstrapService } from '@web-app/shared/services/app-data-bootstrap.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { IamFacade } from '@shared-services/store/iam/iam.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { SessionState } from '@shared-services/store/session/session.state';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';
import { PostLoginWorkflowService } from './post-login-workflow.service';

describe('PostLoginWorkflowService (learning context)', () => {
  let service: PostLoginWorkflowService;
  let state: Partial<SessionState>;
  let user: UserModel;
  let router: MockedObject<Router>;
  let userRole: MockedObject<UserRoleFacade>;
  let iam: MockedObject<IamFacade>;
  let bootstrap: MockedObject<AppDataBootstrapService>;
  let common: {
    loginedUserInfo: UserModel | null;
    userPermissions: string[];
  };

  const personal = (roleCodes: string[], permissions: string[] = []): MyLearningContext => ({
    user_id: 'u1',
    mode: 'personal',
    organization_id: null,
    role_codes: roleCodes,
    permissions,
  });

  beforeEach(() => {
    state = { contextMode: null, contextRoleCodes: [], pendingJoinCode: null };
    user = { id: 'u1', email: 'a@example.com', organization_id: 'old-org' } as UserModel;
    common = { loginedUserInfo: user, userPermissions: [] };

    const session = {
      patch: vi.fn().mockImplementation((v: Partial<SessionState>) => Object.assign(state, v)),
      setLoginDetails: vi.fn(),
      contextMode: () => state.contextMode ?? null,
      contextRoleCodes: () => state.contextRoleCodes ?? [],
      pendingJoinCode: () => state.pendingJoinCode ?? null,
      pendingRoleIntent: () => state.pendingRoleIntent ?? null,
      pendingOrganizationId: () => null,
      organizationId: () => state.organizationId ?? null,
      pendingUserOrganizations: () => [],
    };
    router = {
      navigate: vi.fn().mockName('Router.navigate'),
    } as unknown as typeof router;
    userRole = {
      myContext: vi.fn().mockName('UserRoleFacade.myContext'),
      getOverview: vi.fn().mockName('UserRoleFacade.getOverview'),
      becomeTeacher: vi.fn().mockName('UserRoleFacade.becomeTeacher'),
    } as unknown as typeof userRole;
    iam = {
      loadOrganizationsForUser: vi.fn().mockName('IamFacade.loadOrganizationsForUser'),
      loadUsers: vi.fn().mockName('IamFacade.loadUsers'),
    } as unknown as typeof iam;
    iam.loadOrganizationsForUser.mockReturnValue(of([]));
    bootstrap = {
      loadCoreData: vi.fn().mockName('AppDataBootstrapService.loadCoreData'),
    } as unknown as typeof bootstrap;

    TestBed.configureTestingModule({
      providers: [
        PostLoginWorkflowService,
        { provide: Router, useValue: router },
        { provide: CommonService, useValue: common },
        { provide: IamFacade, useValue: iam },
        { provide: UserRoleFacade, useValue: userRole },
        { provide: AssignTeacherService, useValue: {} },
        { provide: RosterRegistrationService, useValue: {} },
        {
          provide: BrandingService,
          useValue: { reloadForOrganization: () => Promise.resolve() },
        },
        { provide: SessionFacade, useValue: session },
        { provide: AppDataBootstrapService, useValue: bootstrap },
      ],
    });
    service = TestBed.inject(PostLoginWorkflowService);
  });

  describe('enterPersonalMode', () => {
    it('leaves the organization and acts as a student by default', async () => {
      userRole.myContext.mockReturnValue(of(personal([], ['course.view_public', 'course.enroll'])));

      await service.enterPersonalMode();

      expect(state.contextMode).toBe('personal');
      expect(state.organizationId).toBeNull();
      expect(state.userPermissions).toEqual(['course.view_public', 'course.enroll']);
      expect(user.role).toBe('student');
      expect(user.organization_id).toBeUndefined();
      expect(bootstrap.loadCoreData).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('acts as a teacher once the server reports the teacher role', async () => {
      userRole.myContext.mockReturnValue(of(personal(['teacher'], ['course.create'])));

      await service.enterPersonalMode();

      expect(user.role).toBe('teacher');
      expect(state.contextRoleCodes).toEqual(['teacher']);
    });

    it('still enters as a student with no permissions when the context cannot be read', async () => {
      userRole.myContext.mockReturnValue(throwError(() => new Error('offline')));

      await service.enterPersonalMode();

      expect(user.role).toBe('student');
      expect(state.userPermissions).toEqual([]);
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('opens a saved join link before the dashboard', async () => {
      state.pendingJoinCode = 'K7M2Q9XA';
      userRole.myContext.mockReturnValue(of(personal([])));

      await service.enterPersonalMode();

      expect(router.navigate).toHaveBeenCalledWith(['/join/K7M2Q9XA']);
    });

    it('makes someone who signed up as a teacher an independent teacher', async () => {
      state.pendingRoleIntent = 'teacher';
      userRole.becomeTeacher.mockReturnValue(of({ created: true }));
      userRole.myContext.mockReturnValue(of(personal(['teacher'], ['course.create'])));

      await service.enterPersonalMode();

      expect(userRole.becomeTeacher).toHaveBeenCalled();
      expect(user.role).toBe('teacher');
    });

    it('does not ask a student to become a teacher', async () => {
      state.pendingRoleIntent = 'student';
      userRole.myContext.mockReturnValue(of(personal([])));

      await service.enterPersonalMode();

      expect(userRole.becomeTeacher).not.toHaveBeenCalled();
    });

    it('still enters when becoming a teacher fails', async () => {
      state.pendingRoleIntent = 'teacher';
      userRole.becomeTeacher.mockReturnValue(throwError(() => new Error('nope')));
      userRole.myContext.mockReturnValue(of(personal([])));

      await service.enterPersonalMode();

      expect(user.role).toBe('student');
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('can skip routing for the org picker, which routes itself', async () => {
      userRole.myContext.mockReturnValue(of(personal([])));
      await service.enterPersonalMode({ skipRouting: true });
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('refuses when the session is gone', async () => {
      common.loginedUserInfo = null;
      await expect(service.enterPersonalMode()).rejects.toThrowError(/session expired/i);
    });
  });

  describe('refreshContext', () => {
    it('promotes a personal student to teacher after becoming one', async () => {
      state.contextMode = 'personal';
      userRole.myContext.mockReturnValue(of(personal(['teacher'], ['course.create'])));

      await service.refreshContext();

      expect(user.role).toBe('teacher');
      expect(state.userPermissions).toEqual(['course.create']);
    });

    it('does not change the role in an organization', async () => {
      state.contextMode = 'organization';
      user.role = 'student';
      userRole.myContext.mockReturnValue(
        of({ ...personal(['teacher']), mode: 'organization' as const, organization_id: 'org-1' })
      );

      await service.refreshContext();

      expect(user.role).toBe('student');
    });
  });

  describe('completeLogin', () => {
    it('goes straight to the personal dashboard when the user has no organization', async () => {
      userRole.myContext.mockReturnValue(of(personal([])));

      await service.completeLogin({
        jwt: 'jwt',
        loginType: 'user',
        profile: { id: 'u1', email: 'a@example.com' },
      });

      expect(state.contextMode).toBe('personal');
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
      expect(router.navigate).not.toHaveBeenCalledWith(['/org-picker']);
    });

    it('still shows the organization picker when the user belongs to one', async () => {
      iam.loadOrganizationsForUser.mockReturnValue(of([{ id: 'org-1', name: 'Acme' } as never]));

      await service.completeLogin({
        jwt: 'jwt',
        loginType: 'user',
        profile: { id: 'u1', email: 'a@example.com' },
      });

      expect(state.needsOrgPicker).toBe(true);
      expect(router.navigate).toHaveBeenCalledWith(['/org-picker']);
    });
  });
});
