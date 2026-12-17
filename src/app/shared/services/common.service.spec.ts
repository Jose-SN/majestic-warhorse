import { TestBed } from '@angular/core/testing';
import { ToastrService } from 'ngx-toastr';

import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { ContextMode } from 'src/app/store/session/session.state';
import { CommonService } from './common.service';

describe('CommonService', () => {
  let service: CommonService;
  let contextMode: ContextMode | null;
  let roles: Array<{
    status?: string;
  }>;

  beforeEach(() => {
    contextMode = null;
    roles = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: ToastrService, useValue: {} },
        {
          provide: SessionFacade,
          useValue: {
            contextMode: () => contextMode,
            get userRolesValue() {
              return roles;
            },
          },
        },
      ],
    });
    service = TestBed.inject(CommonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isAwaitingOrganizationApproval', () => {
    beforeEach(() => {
      service.loginedUserInfo = { role: 'student' } as UserModel;
    });

    it('is true for an organization student with no approved role', () => {
      contextMode = 'organization';
      expect(service.isAwaitingOrganizationApproval()).toBe(true);
    });

    it('is false once the organization approved a role', () => {
      contextMode = 'organization';
      roles = [{ status: 'active' }];
      expect(service.isAwaitingOrganizationApproval()).toBe(false);
    });

    it('is false for someone on their own, who has no organization to wait for', () => {
      contextMode = 'personal';
      expect(service.isAwaitingOrganizationApproval()).toBe(false);
    });
  });

  describe('getProfileImageUrl', () => {
    it('decodes the escaped slashes in the stored URL', () => {
      service.loginedUserInfo = { id: 'u1', profile_image: 'https:&#x2F;&#x2F;cdn.test&#x2F;me.png' } as UserModel;
      expect(service.getProfileImageUrl()).toBe('https://cdn.test/me.png');
    });

    it('prefers the full user record over the login payload', () => {
      service.loginedUserInfo = { id: 'u1', profile_image: 'https://old.test/a.png' } as UserModel;
      service.allUsersList = [{ id: 'u1', profileImage: 'https://new.test/b.png' } as UserModel];
      expect(service.getProfileImageUrl()).toBe('https://new.test/b.png');
    });

    it('is empty when the user has no photo', () => {
      service.loginedUserInfo = { id: 'u1' } as UserModel;
      expect(service.getProfileImageUrl()).toBe('');
    });
  });
});
