import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PostLoginWorkflowService } from '@web-app/core/auth/post-login-workflow.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { ContextMode } from '@shared-services/store/session/session.state';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';
import { AffiliationsSettingsComponent } from './affiliations-settings.component';

describe('AffiliationsSettingsComponent', () => {
  let fixture: ComponentFixture<AffiliationsSettingsComponent>;
  let userRole: MockedObject<UserRoleFacade>;
  let postLogin: MockedObject<PostLoginWorkflowService>;
  let common: MockedObject<CommonService>;

  function setup(opts: {
    mode: ContextMode;
    roles?: Array<{
      role_code: string;
      status: string;
    }>;
    permissions?: string[];
  }): HTMLElement {
    userRole = {
      becomeTeacher: vi.fn().mockName('UserRoleFacade.becomeTeacher'),
    } as unknown as typeof userRole;
    postLogin = {
      refreshContext: vi.fn().mockName('PostLoginWorkflowService.refreshContext'),
      joinOrganization: vi.fn().mockName('PostLoginWorkflowService.joinOrganization'),
    } as unknown as typeof postLogin;
    postLogin.refreshContext.mockResolvedValue();
    postLogin.joinOrganization.mockResolvedValue();
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
    } as unknown as typeof common;
    const permissions = opts.permissions ?? [];

    TestBed.configureTestingModule({
      imports: [AffiliationsSettingsComponent],
      providers: [
        provideRouter([]),
        { provide: UserRoleFacade, useValue: userRole },
        { provide: PostLoginWorkflowService, useValue: postLogin },
        { provide: CommonService, useValue: common },
        {
          provide: SessionFacade,
          useValue: {
            contextMode: () => opts.mode,
            activeOrganizationName: () => 'Acme Academy',
            organizationName: () => '',
            userRoles: () => opts.roles ?? [],
            userPermissions: () => permissions,
            hasCapability: (code: string) => permissions.includes(code),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(AffiliationsSettingsComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';
  const button = (el: HTMLElement, label: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(label));

  describe('on their own', () => {
    it('shows student as always on and offers to become a teacher', () => {
      const el = setup({ mode: 'personal', permissions: ['course.view_public', 'course.enroll'] });

      expect(text(el)).toContain('On your own');
      expect(text(el)).toContain('Always on');
      expect(text(el)).toContain('Browse public courses');
      expect(button(el, 'Become a teacher')).toBeTruthy();
    });

    it('becomes a teacher without approval and refreshes the context', async () => {
      const el = setup({ mode: 'personal' });
      userRole.becomeTeacher.mockReturnValue(of({ created: true }));

      button(el, 'Become a teacher')!.click();
      await fixture.whenStable();

      expect(userRole.becomeTeacher).toHaveBeenCalled();
      expect(postLogin.refreshContext).toHaveBeenCalled();
      expect(vi.mocked(common.openToaster).mock.lastCall![0].message).toContain('teach on your own');
    });

    it('links an independent teacher to their students instead of offering the button again', () => {
      const el = setup({ mode: 'personal', permissions: ['assignment.manage', 'course.create'] });

      expect(button(el, 'Become a teacher')).toBeUndefined();
      expect(text(el)).toContain('Manage students');
      expect(text(el)).toContain('Create courses');
    });

    it('reports a failure to become a teacher', async () => {
      const el = setup({ mode: 'personal' });
      userRole.becomeTeacher.mockReturnValue(throwError(() => ({ message: 'Server down' })));

      button(el, 'Become a teacher')!.click();
      await fixture.whenStable();

      expect(vi.mocked(common.openToaster).mock.lastCall![0].message).toContain('Server down');
      expect(fixture.componentInstance.busy()).toBe(false);
    });
  });

  describe('in an organization', () => {
    it('shows each role with its approval state', () => {
      const el = setup({
        mode: 'organization',
        roles: [
          { role_code: 'student', status: 'active' },
          { role_code: 'teacher', status: 'pending' },
        ],
      });

      expect(text(el)).toContain('Acme Academy');
      expect(text(el)).toContain('Waiting for approval');
      expect(text(el)).toContain('Approved');
      expect(button(el, 'Request to be')).toBeUndefined();
    });

    it('requests the teacher role from the organization without leaving the page', async () => {
      const el = setup({
        mode: 'organization',
        roles: [{ role_code: 'student', status: 'active' }],
      });

      button(el, 'Request to be a teacher')!.click();
      await fixture.whenStable();

      expect(postLogin.joinOrganization).toHaveBeenCalledWith('teacher', { skipRouting: true });
      expect(vi.mocked(common.openToaster).mock.lastCall![0].message).toContain(
        'Acme Academy will review'
      );
    });

    it('lets someone declined ask again', () => {
      const el = setup({
        mode: 'organization',
        roles: [{ role_code: 'teacher', status: 'rejected' }],
      });
      expect(button(el, 'Ask again to be a teacher')).toBeTruthy();
    });
  });
});
