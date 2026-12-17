import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { SettingsPageComponent } from './settings-page.component';
import { LogoutService } from '@web-app/core/auth/logout.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';

@Component({ selector: 'app-account-settings', template: '<p>account-stub</p>' })
class AccountStub {}
@Component({ selector: 'app-org-permissions', template: '<p>permissions-stub</p>' })
class PermissionsStub {}
@Component({ selector: 'app-org-invite', template: '<p>invite-stub</p>' })
class InviteStub {}
@Component({ selector: 'app-affiliations-settings', template: '<p>roles-stub</p>' })
class RolesStub {}
@Component({ selector: 'app-customize-app', template: '<p>customize-stub</p>' })
class CustomizeStub {}
@Component({ selector: 'app-privacy-settings', template: '<p>privacy-stub</p>' })
class PrivacyStub {}
@Component({ selector: 'app-category-manager', template: '<p>categories-stub</p>' })
class CategoriesStub {}
@Component({ selector: 'app-certificate-template-manager', template: '<p>certificates-stub</p>' })
class CertificatesStub {}
@Component({ selector: 'app-platform-audit-log', template: '<p>activity-stub</p>' })
class ActivityStub {}

describe('SettingsPageComponent', () => {
  function create(tab: string | null, role: string) {
    const params$ = new BehaviorSubject(convertToParamMap(tab ? { tab } : {}));
    const navigate = vi.fn().mockResolvedValue(true);
    const logout = { logOutApplication: vi.fn() };
    const user = {
      role,
      first_name: 'Maya',
      last_name: 'Lin',
      contact: { email: 'maya@example.org' },
    };
    TestBed.configureTestingModule({
      imports: [SettingsPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: params$ } },
        { provide: Router, useValue: { navigate } },
        { provide: CommonService, useValue: { loginedUserInfo: user, getProfileImageUrl: () => 'https://cdn.test/maya.png' } },
        {
          provide: SessionFacade,
          useValue: { loginType: () => (role === 'organization' ? 'organization' : 'user') },
        },
        { provide: LogoutService, useValue: logout },
      ],
    });
    TestBed.overrideComponent(SettingsPageComponent, {
      set: {
        imports: [
          AccountStub,
          InviteStub,
          RolesStub,
          PermissionsStub,
          CustomizeStub,
          PrivacyStub,
          CategoriesStub,
          CertificatesStub,
          ActivityStub,
        ],
      },
    });
    const fixture = TestBed.createComponent(SettingsPageComponent);
    fixture.detectChanges();
    return { fixture, navigate, logout, el: fixture.nativeElement as HTMLElement };
  }

  const labels = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('[data-testid="settings-tab-label"]')).map((b) =>
      b.textContent?.trim()
    );

  it('lists organization sections and account sections for an organization', () => {
    const { el } = create('account', 'organization');
    const text = labels(el).join('|');
    [
      'Roles and access',
      'Invite people',
      'Branding',
      'Course categories',
      'Certificate template',
      'Audit log',
      'Profile',
      'Security',
      'Privacy and data',
    ].forEach((name) => expect(text).toContain(name));
    // An organization account has no personal roles to manage.
    expect(text).not.toContain('Roles and affiliations');
    expect(el.querySelector('[data-testid="members-link"]')).not.toBeNull();
  });

  it('shows only account sections to other roles', () => {
    const { el } = create('account', 'student');
    const text = labels(el).join('|');
    expect(text).toContain('Profile');
    expect(text).toContain('Security');
    expect(text).toContain('Privacy and data');
    expect(text).toContain('Roles and affiliations');
    expect(text).not.toContain('Branding');
    expect(text).not.toContain('Invite people');
    expect(text).not.toContain('Roles and access');
    expect(el.querySelector('[data-testid="members-link"]')).toBeNull();
  });

  it('summarizes the signed-in person in the profile card', () => {
    const { el } = create('account', 'teacher');
    const card = el.querySelector('[data-testid="profile-card"]')?.textContent ?? '';
    expect(card).toContain('Maya Lin');
    expect(card).toContain('maya@example.org');
    expect(card).toContain('Teacher');
  });

  it('shows the profile photo in the profile card', () => {
    const { el } = create('account', 'teacher');
    const img = el.querySelector('[data-testid="profile-card"] img');
    expect(img?.getAttribute('src')).toBe('https://cdn.test/maya.png');
  });

  it('renders the section named in the address with its title and save action', () => {
    const { el } = create('security', 'student');
    expect(el.textContent).toContain('account-stub');
    expect(el.querySelector('[data-testid="settings-title"]')?.textContent).toContain('Security');
    const save = el.querySelector<HTMLButtonElement>('[data-testid="settings-save"]')!;
    expect(save.textContent).toContain('Update password');
    expect(save.getAttribute('form')).toBe('account-form');
  });

  it('has no header save on sections that save themselves', () => {
    const { el } = create('categories', 'organization');
    expect(el.textContent).toContain('categories-stub');
    expect(el.querySelector('[data-testid="settings-save"]')).toBeNull();
  });

  it('opens the invitation links for an organization', () => {
    expect(create('invite', 'organization').el.textContent).toContain('invite-stub');
  });

  it('opens the roles page for a person', () => {
    expect(create('roles', 'teacher').el.textContent).toContain('roles-stub');
  });

  it('sends a student away from an organization-only section', () => {
    const { navigate } = create('customize', 'student');
    expect(navigate).toHaveBeenCalledWith(['/settings', 'account'], { replaceUrl: true });
  });

  it('navigates to the chosen section and to the members page', () => {
    const { el, navigate } = create('account', 'organization');
    Array.from(el.querySelectorAll<HTMLButtonElement>('[data-testid="settings-tab"]'))
      .find((b) => b.textContent?.includes('Privacy and data'))
      ?.click();
    expect(navigate).toHaveBeenCalledWith(['/settings', 'privacy']);
    el.querySelector<HTMLButtonElement>('[data-testid="members-link"]')!.click();
    expect(navigate).toHaveBeenCalledWith(['/people']);
  });

  it('logs out from the sidebar', () => {
    const { el, logout } = create('account', 'student');
    el.querySelector<HTMLButtonElement>('[data-testid="log-out"]')!.click();
    expect(logout.logOutApplication).toHaveBeenCalled();
  });
});
