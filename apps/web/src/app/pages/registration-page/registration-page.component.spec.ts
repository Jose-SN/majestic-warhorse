import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { OAuthService } from '@web-app/core/auth/oauth.service';
import { BrandingService } from '@web-app/core/branding/branding.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { IamFacade } from '@shared-services/store/iam/iam.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { RegistrationPageComponent } from './registration-page.component';
import { RegistrationPageService } from './registration-page.service';

describe('RegistrationPageComponent', () => {
  let fixture: ComponentFixture<RegistrationPageComponent>;
  let component: RegistrationPageComponent;

  const orgs = [
    { id: 'org-1', name: 'Acme Academy' },
    { id: 'org-2', name: 'Beta School' },
  ];

  function setup(query: Record<string, string> = {}): HTMLElement {
    const branding = { appName: 'PetaxAI Learning', logoUrl: '', tagline: '' };
    TestBed.configureTestingModule({
      imports: [RegistrationPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: new Map(Object.entries(query)) } },
        },
        { provide: IamFacade, useValue: { loadOrganizations: () => of(orgs) } },
        { provide: OAuthService, useValue: {} },
        { provide: RegistrationPageService, useValue: {} },
        { provide: SessionFacade, useValue: { patch: () => undefined } },
        { provide: CommonService, useValue: { loginedUserInfo: null, allUsersList: [] } },
        {
          provide: BrandingService,
          useValue: {
            branding$: of(branding),
            branding,
            displayLogoUrl: () => '',
          },
        },
      ],
    });
    fixture = TestBed.createComponent(RegistrationPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const fillRequired = () =>
    component.createAccountForm.patchValue({
      firstName: 'Ada',
      email: 'ada@example.org',
      phone: '07990268510',
      password: 'Passw0rd!x',
      confirmPassword: 'Passw0rd!x',
    });

  it('should create', () => {
    setup();
    expect(component).toBeTruthy();
  });

  it('does not require an organization, so someone can study or teach on their own', () => {
    setup();
    fillRequired();

    expect(component.createAccountForm.get('organization_id')?.value).toBe('');
    expect(component.createAccountForm.get('organization_id')?.errors).toBeNull();
    expect(component.createAccountForm.valid).toBe(true);
  });

  it('starts on "no organization" even when organizations exist', () => {
    const el = setup();
    const select = el.querySelector<HTMLSelectElement>('#organization')!;

    expect(select.value).toBe('');
    expect(select.options[0].textContent).toContain('No organization');
    expect(el.textContent).toContain('Organization (optional)');
  });

  it('preselects the role and organization from an invitation link', () => {
    setup({ role: 'teacher', organization: 'org-2' });

    expect(component.createAccountForm.get('role')?.value).toBe('teacher');
    expect(component.createAccountForm.get('organization_id')?.value).toBe('org-2');
  });

  it('ignores an invited organization that does not exist', () => {
    setup({ role: 'student', organization: 'org-missing' });

    expect(component.createAccountForm.get('role')?.value).toBe('student');
    expect(component.createAccountForm.get('organization_id')?.value).toBe('');
  });

  it('ignores an unknown role in the link, so it cannot ask for admin', () => {
    setup({ role: 'org_admin', organization: 'org-1' });

    expect(component.createAccountForm.get('role')?.value).toBe('student');
  });
});
