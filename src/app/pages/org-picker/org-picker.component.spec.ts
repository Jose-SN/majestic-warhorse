import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { PostLoginWorkflowService } from 'src/app/core/auth/post-login-workflow.service';
import { UserOrganizationEntry } from 'src/app/models/organization-picker.model';
import { CommonService } from 'src/app/shared/services/common.service';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { OrgPickerComponent } from './org-picker.component';

describe('OrgPickerComponent', () => {
  let fixture: ComponentFixture<OrgPickerComponent>;
  let postLogin: MockedObject<PostLoginWorkflowService>;
  let common: MockedObject<CommonService>;
  let router: Router;

  async function setup(
    orgs: UserOrganizationEntry[],
    queryParams: Record<string, string> = {}
  ): Promise<HTMLElement> {
    postLogin = {
      enterPersonalMode: vi.fn().mockName('PostLoginWorkflowService.enterPersonalMode'),
      selectOrganization: vi.fn().mockName('PostLoginWorkflowService.selectOrganization'),
      continueRoutingForCurrentUser: vi
        .fn()
        .mockName('PostLoginWorkflowService.continueRoutingForCurrentUser'),
    } as unknown as typeof postLogin;
    postLogin.enterPersonalMode.mockResolvedValue();
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
      loginedUserInfo: { id: 'u1', email: 'a@example.com' },
    } as unknown as typeof common;

    TestBed.configureTestingModule({
      imports: [OrgPickerComponent],
      providers: [
        provideRouter([]),
        { provide: PostLoginWorkflowService, useValue: postLogin },
        { provide: CommonService, useValue: common },
        { provide: LogoutService, useValue: { logOutApplication: () => undefined } },
        { provide: IamFacade, useValue: { loadOrganizationsForUser: () => of(orgs) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: new Map(Object.entries(queryParams)) } },
        },
        {
          provide: SessionFacade,
          useValue: {
            isAuthenticated: () => true,
            organizationId: () => '',
            pendingUserOrganizations: () => [],
            loginDetailsValue: null,
            patch: () => undefined,
            setNeedsOrgPicker: () => undefined,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(OrgPickerComponent);
    fixture.detectChanges();
    // loadOrganizations awaits a promise, which whenStable does not track without a zone.
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';

  it('enters personal mode instead of dead-ending when the user has no organization', async () => {
    await setup([]);

    expect(postLogin.enterPersonalMode).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalledWith(['/approval-pending'], expect.anything());
  });

  it('offers "Continue on my own" next to the organization list', async () => {
    const el = await setup([
      { id: 'org-1', name: 'Acme', email: 'hi@acme.test' } as UserOrganizationEntry,
    ]);

    expect(postLogin.enterPersonalMode).not.toHaveBeenCalled();
    const button = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Continue on my own'
    );
    expect(button).toBeTruthy();

    button!.click();
    expect(postLogin.enterPersonalMode).toHaveBeenCalled();
  });

  it('reports a failure to continue on their own', async () => {
    await setup([{ id: 'org-1', name: 'Acme' } as UserOrganizationEntry]);
    postLogin.enterPersonalMode.mockRejectedValue(new Error('Network down'));

    await fixture.componentInstance.continueOnMyOwn();

    expect(vi.mocked(common.openToaster).mock.lastCall![0].message).toBe('Network down');
    expect(fixture.componentInstance.submitting()).toBe(false);
    expect(text(fixture.nativeElement)).toContain('Continue on my own');
  });
});
