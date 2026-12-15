import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { SettingsPageComponent } from './settings-page.component';
import { CommonService } from 'src/app/shared/services/common.service';
import { SessionFacade } from 'src/app/store/session/session.facade';

@Component({ selector: 'app-account-settings', template: '<p>account</p>' })
class AccountStub {}
@Component({ selector: 'app-org-permissions', template: '<p>permissions</p>' })
class PermissionsStub {}
@Component({ selector: 'app-customize-app', template: '<p>customize</p>' })
class CustomizeStub {}
@Component({ selector: 'app-privacy-settings', template: '<p>privacy</p>' })
class PrivacyStub {}

describe('SettingsPageComponent', () => {
  function create(tab: string | null, role: string) {
    const params$ = new BehaviorSubject(convertToParamMap(tab ? { tab } : {}));
    const navigate = jasmine.createSpy('navigate').and.resolveTo(true);
    TestBed.configureTestingModule({
      imports: [SettingsPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: params$ } },
        { provide: Router, useValue: { navigate } },
        { provide: CommonService, useValue: { loginedUserInfo: { role } } },
        { provide: SessionFacade, useValue: { loginType: () => (role === 'organization' ? 'organization' : 'user') } },
      ],
    });
    TestBed.overrideComponent(SettingsPageComponent, {
      set: { imports: [AccountStub, PermissionsStub, CustomizeStub, PrivacyStub] },
    });
    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();
    return { fixture, navigate, el: fixture.nativeElement as HTMLElement };
  }

  const tabLabels = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('[data-testid="settings-tab"]')).map((b) => b.textContent?.trim());

  it('shows all four sections to an organization', () => {
    const { el } = create('account', 'organization');
    const labels = tabLabels(el);
    expect(labels.length).toBe(4);
    ['Account & profile', 'Org permissions', 'White-label & app', 'Privacy & exports'].forEach((name, i) =>
      expect(labels[i]).toContain(name)
    );
  });

  it('hides the organization-only sections from other roles', () => {
    const { el } = create('account', 'student');
    const labels = tabLabels(el).join('|');
    expect(labels).toContain('Account & profile');
    expect(labels).toContain('Privacy & exports');
    expect(labels).not.toContain('Org permissions');
    expect(labels).not.toContain('White-label');
  });

  it('renders the section named in the address and updates the title', () => {
    const { el } = create('permissions', 'organization');
    expect(el.textContent).toContain('permissions');
    expect(el.querySelector('[data-testid="settings-title"]')?.textContent).toContain('Organization permissions');
  });

  it('sends a student away from an organization-only section', () => {
    const { navigate } = create('customize', 'student');
    expect(navigate).toHaveBeenCalledWith(['/settings', 'account'], { replaceUrl: true });
  });

  it('navigates to the chosen section', () => {
    const { el, navigate } = create('account', 'organization');
    const privacy = Array.from(el.querySelectorAll<HTMLButtonElement>('[data-testid="settings-tab"]')).find((b) =>
      b.textContent?.includes('Privacy')
    );
    privacy?.click();
    expect(navigate).toHaveBeenCalledWith(['/settings', 'privacy']);
  });
});
