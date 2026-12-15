import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccountSettingsComponent } from './account-settings.component';
import { CommonService } from 'src/app/shared/services/common.service';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { RegistrationPageService } from '../registration-page/registration-page.service';

describe('AccountSettingsComponent', () => {
  function create(user: Record<string, unknown>, section: 'profile' | 'security' = 'profile') {
    const common = {
      loginedUserInfo: user,
      allUsersList: [],
      decodeUrl: (u: string) => u,
      openToaster: jasmine.createSpy('openToaster'),
      notifyUserProfileUpdated: jasmine.createSpy('notifyUserProfileUpdated'),
    };
    TestBed.configureTestingModule({
      imports: [AccountSettingsComponent],
      providers: [
        { provide: CommonService, useValue: common },
        { provide: IamFacade, useValue: { loadOrganizations: () => of([]) } },
        { provide: RegistrationPageService, useValue: { imageUrl: '', onFileSelected: jasmine.createSpy(), registerUserInfo: jasmine.createSpy() } },
      ],
    });
    const fixture = TestBed.createComponent(AccountSettingsComponent);
    fixture.componentRef.setInput('section', section);
    fixture.detectChanges();
    return { fixture, common, el: fixture.nativeElement as HTMLElement };
  }

  const student = {
    id: 'u1',
    role: 'student',
    first_name: 'Maya',
    last_name: 'Lin',
    contact: { email: 'maya@example.org', phone: '+14155550194' },
    status: 'active',
  };

  it('shows the signed-in person with a locked email', () => {
    const { el } = create(student);
    expect(el.querySelector('[data-testid="display-name"]')?.textContent).toContain('Maya Lin');
    const email = el.querySelector<HTMLInputElement>('#email')!;
    expect(email.value).toBe('maya@example.org');
    expect(email.disabled).toBeTrue();
    expect(el.querySelector('[data-testid="account-status"]')?.textContent).toContain('Active');
  });

  it('asks for an organization name instead of first and last name for an organization login', () => {
    const { el } = create({ id: 'o1', role: 'organization', name: 'Sunday School', contact: { email: 'o@example.org', phone: '+14155550194' } });
    expect(el.querySelector('#organizationName')).not.toBeNull();
    expect(el.querySelector('#firstname')).toBeNull();
  });

  it('flags an invalid phone number', () => {
    const { fixture, el } = create(student);
    const phone = el.querySelector<HTMLInputElement>('#phone')!;
    phone.value = 'abc';
    phone.dispatchEvent(new Event('input'));
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
    expect(el.textContent).toContain('Please enter a valid mobile number.');
  });

  it('shows only the password fields in the security section', () => {
    const { el } = create(student, 'security');
    expect(el.querySelector('#password')).not.toBeNull();
    expect(el.querySelector('#confirmPassword')).not.toBeNull();
    expect(el.querySelector('#phone')).toBeNull();
    expect(el.querySelector('#email')).toBeNull();
  });

  it('asks for a new password instead of saving an empty one', () => {
    const { fixture, common } = create(student, 'security');
    fixture.componentInstance.onSubmit();
    expect(common.openToaster).toHaveBeenCalled();
    expect(common.openToaster.calls.mostRecent().args[0].message).toContain('Enter a new password');
  });

  it('exposes the form id the settings header save button targets', () => {
    const { el } = create(student);
    expect(el.querySelector('form')?.id).toBe('account-form');
  });
});
