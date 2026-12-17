import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { OrgInviteComponent } from './org-invite.component';

describe('OrgInviteComponent', () => {
  let fixture: ComponentFixture<OrgInviteComponent>;
  let common: MockedObject<CommonService>;

  function setup(organizationId: string | null): HTMLElement {
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
    } as unknown as typeof common;
    TestBed.configureTestingModule({
      imports: [OrgInviteComponent],
      providers: [
        provideRouter([]),
        { provide: CommonService, useValue: common },
        { provide: SessionFacade, useValue: { organizationId: () => organizationId } },
      ],
    });
    fixture = TestBed.createComponent(OrgInviteComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('builds a sign-up link per role for the signed-in organization', () => {
    const el = setup('org 1');
    const urls = Array.from(el.querySelectorAll<HTMLInputElement>('input')).map((i) => i.value);

    expect(urls.length).toBe(2);
    expect(urls[0]).toBe(`${window.location.origin}/signup?organization=org%201&role=teacher`);
    expect(urls[1]).toBe(`${window.location.origin}/signup?organization=org%201&role=student`);
  });

  it('shows no links without an organization', () => {
    const el = setup(null);
    expect(el.querySelectorAll('input').length).toBe(0);
    expect(el.textContent).toContain('Sign in as the organization');
  });

  it('copies a link and says so', async () => {
    const el = setup('org-1');
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    el.querySelector<HTMLButtonElement>('[data-testid="invite-teacher"] button')!.click();
    await fixture.whenStable();

    expect(write).toHaveBeenCalledWith(
      `${window.location.origin}/signup?organization=org-1&role=teacher`
    );
    expect(vi.mocked(common.openToaster).mock.lastCall![0].message).toContain('copied');
  });
});
