import { ChangeDetectionStrategy, Component, ElementRef, HostBinding, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FormValidators } from 'src/app/shared/form-validators';
import { RegistrationPageService } from './registration-page.service';
import { Subject, takeUntil } from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserModel, isOrganization } from '../login-page/model/user-model';
import type { Organization } from 'src/app/models/organization.model';

import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { decodeText } from 'src/app/shared/utils/utils';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { AppBranding } from 'src/app/core/branding/branding.model';
import { OAuthService } from 'src/app/core/auth/oauth.service';
import { SessionFacade } from 'src/app/store/session/session.facade';

@Component({
  selector: 'app-registration-page',
  imports: [FormsModule, ReactiveFormsModule, RouterModule],
  templateUrl: './registration-page.component.html',
  styleUrl: './registration-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistrationPageComponent implements OnDestroy, OnInit {
  @HostBinding('class.signup-standalone')
  readonly isSignupStandalone = true;

  public getPasswordError: (arg1: FormGroup, arg2: string) => boolean;
  public isFieldInvalid: (arg1: FormGroup, arg2: string) => boolean | undefined;
  public isPasswordMismatch: (arg1: FormGroup, arg2: string, arg3: string) => boolean | null;
  public createAccountForm!: FormGroup;
  private formValidator = new FormValidators();
  private destroy$ = new Subject<void>();
  /** true when org is logged in OR user chose to register as organization (public signup) */
  public isAdminLogin: boolean = false;
  public registrationMode: 'student' | 'teacher' | 'organization' = 'student';

  get selectedRole(): string {
    return this.createAccountForm?.get('role')?.value || this.registrationMode;
  }

  setRegistrationRole(role: 'student' | 'teacher' | 'organization'): void {
    this.registrationMode = role;
    this.isAdminLogin = role === 'organization';
    this.createAccountForm.patchValue({ role });
    if (role !== 'organization') {
      this.loadOrganizations();
    }
  }
  public showPassword: boolean = false;
  public showConfirmPassword: boolean = false;
  readonly isGoogleLoading = signal(false);
  readonly organizationsList = signal<Organization[]>([]);
  /** Organization named by an invitation link (`?organization=<id>`), preselected once the list loads. */
  private invitedOrganizationId = '';
  readonly brandLogo = signal('');
  readonly appName = signal('');
  readonly tagline = signal('');
  public profileUrl: string = '../../../../assets/images/img-placeholder.jpg';
  readonly profileImageInput =
    viewChild.required<ElementRef<HTMLInputElement>>('profileImageInput');

  constructor(
    private router: Router,
    private formBuilder: FormBuilder,
    private commonService: CommonService,
    public registrationService: RegistrationPageService,
    private iam: IamFacade,
    private oauthService: OAuthService,
    private brandingService: BrandingService,
    private session: SessionFacade,
    private route: ActivatedRoute
  ) {
    this.createAccountForm = this.formBuilder.group(
      {
        firstName: ['', [Validators.required]],
        lastName: ['', []],
        profileImage: [''],
        email: ['', [Validators.required, Validators.email]],
        phone: ['', [Validators.required, Validators.pattern('^\\+?\\d{10,15}$')]],
        password: [
          '',
          [
            Validators.required,
            Validators.minLength(6),
            this.formValidator.customPasswordValidator,
          ],
        ],
        confirmPassword: ['', [Validators.required]],
        role: ['student', [Validators.required]],
        status: ['active'],
        organization_id: [''],
        name: [''],
      },
      {
        validator: this.formValidator.passwordMatchValidator.bind(this.createAccountForm),
      }
    );
    this.isFieldInvalid = this.formValidator.isFieldInvalid;
    this.getPasswordError = this.formValidator.getPasswordError;
    this.isPasswordMismatch = this.formValidator.isPasswordMismatch;
  }

  ngOnInit(): void {
    this.brandingService.branding$
      .pipe(takeUntil(this.destroy$))
      .subscribe((b) => this.applyBrand(b));
    this.applyBrand(this.brandingService.branding);
    this.readInvitation();
    this.loadOrganizations();
    this.setupRoleValidators();

    if (this.commonService?.loginedUserInfo) {
      const loginedId = this.commonService.loginedUserInfo?.id;
      const loginedUser: UserModel | Organization =
        (this.commonService.allUsersList.find(
          (user: UserModel) => user.id === loginedId
        ) as UserModel) || this.commonService.loginedUserInfo;

      const firstName = !isOrganization(loginedUser)
        ? loginedUser?.first_name || loginedUser?.firstName || ''
        : '';
      const lastName = !isOrganization(loginedUser)
        ? loginedUser?.last_name || loginedUser?.lastName || ''
        : '';
      const email = loginedUser?.contact?.email || (loginedUser as UserModel)?.email || '';
      const phone = loginedUser?.contact?.phone || (loginedUser as UserModel)?.phone || '';
      const profileImage =
        loginedUser?.profile_image || (loginedUser as UserModel)?.profileImage || '';
      const role =
        (loginedUser as UserModel)?.role ||
        (isOrganization(loginedUser) ? 'organization' : 'student');
      const orgName = isOrganization(loginedUser)
        ? loginedUser.name
        : (loginedUser as UserModel)?.name || '';

      const userFormInfo = {
        password: '',
        profileImage: '',
        status: (loginedUser as UserModel)?.status || 'active',
        confirmPassword: '',
        role,
        email,
        phone,
        lastName,
        firstName,
        organization_id: (loginedUser as UserModel)?.organization_id || '',
        name: orgName,
      };
      this.profileUrl = this.commonService.decodeUrl(profileImage) as string;
      this.registrationService.imageUrl = this.profileUrl;
      this.isAdminLogin = role === 'organization';
      this.createAccountForm.setValue(userFormInfo);
      this.createAccountForm?.get('role')?.disable();
      this.createAccountForm?.get('organization_id')?.disable();
      this.createAccountForm.markAllAsTouched();

      if (this.profileUrl) {
        this.createAccountForm.get('profileImage')?.clearValidators();
      }
    } else {
      const params = new URLSearchParams(window.location.search);
      const type = params.get('type');
      if (type === 'organization' || type === 'teacher' || type === 'student') {
        this.setRegistrationRole(type);
      }
    }
  }

  unescapeHtml(text: string): string {
    return decodeText(text);
  }

  triggerFileInput(): void {
    this.profileImageInput()?.nativeElement?.click();
  }

  async onFileSelected(event: Event): Promise<void> {
    const target = event.target as HTMLInputElement;
    const files = target.files;
    if (!files?.length) return;
    const successData: { [key: string]: string | boolean } =
      await this.registrationService.onFileSelected(this.destroy$, files[0]);
    if (successData['success']) {
      this.profileUrl = successData['url'] as string;
    } else {
      this.createAccountForm.get('profileImage')?.setValue('');
      this.commonService.openToaster({
        message: 'Error while uploading image, please re-upload',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    }
    target.value = '';
  }

  onSubmit() {
    this.createAccountForm.markAllAsTouched();
    if (this.createAccountForm.valid) {
      const userFormInfo = this.createAccountForm.getRawValue();
      userFormInfo.email =
        this.createAccountForm.get('email')?.value ||
        this.commonService.loginedUserInfo?.contact?.email ||
        '';
      userFormInfo.phone =
        this.createAccountForm.get('phone')?.value ||
        this.commonService.loginedUserInfo?.contact?.phone ||
        '';
      userFormInfo.firstName = this.createAccountForm.get('firstName')?.value;
      userFormInfo.lastName = this.createAccountForm.get('lastName')?.value;
      userFormInfo.profileImage = this.registrationService.imageUrl;
      userFormInfo.role = this.createAccountForm.get('role')?.value;
      userFormInfo.status = this.createAccountForm.get('status')?.value;
      userFormInfo.password = this.createAccountForm.get('password')?.value;
      userFormInfo.confirmPassword = this.createAccountForm.get('confirmPassword')?.value;
      userFormInfo.organization_id = this.createAccountForm.get('organization_id')?.value;
      userFormInfo.name = this.createAccountForm.get('name')?.value;
      this.registrationService
        .registerUserInfo(this.destroy$, userFormInfo, false)
        .then((clearForms) => {
          if (clearForms) {
            if (this.isAdminLogin || this.createAccountForm.get('role')?.value === 'organization') {
              this.createAccountForm.reset();
              this.router.navigate(['/login']);
            }
          }
        });
    } else {
      console.error('Form is invalid');
    }
  }

  private setupRoleValidators(): void {
    const roleControl = this.createAccountForm.get('role');
    const nameControl = this.createAccountForm.get('name');
    const orgIdControl = this.createAccountForm.get('organization_id');
    const firstNameControl = this.createAccountForm.get('firstName');

    const updateValidators = () => {
      const role = roleControl?.value;
      if (role === 'organization') {
        nameControl?.setValidators([Validators.required]);
        orgIdControl?.clearValidators();
        firstNameControl?.clearValidators();
      } else {
        nameControl?.clearValidators();
        // An organization is optional: without one, the user studies or teaches on their own.
        orgIdControl?.clearValidators();
        firstNameControl?.setValidators([Validators.required]);
      }
      nameControl?.updateValueAndValidity();
      orgIdControl?.updateValueAndValidity();
      firstNameControl?.updateValueAndValidity();
    };

    roleControl?.valueChanges.subscribe(() => updateValidators());
    updateValidators();
  }

  loadOrganizations(): void {
    this.iam
      .loadOrganizations()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (organizations) => {
          this.organizationsList.set(organizations ?? []);
          const invited = this.invitedOrganizationId;
          const control = this.createAccountForm.get('organization_id');
          if (invited && !control?.value && (organizations ?? []).some((o) => o.id === invited)) {
            control?.setValue(invited);
          }
        },
        error: (err) => {
          console.error('Error loading organizations:', err);
        },
      });
  }

  /** An invitation link carries the organization and the role the person is invited to. */
  private readInvitation(): void {
    const params = this.route.snapshot.queryParamMap;
    const role = params.get('role');
    if (role === 'teacher' || role === 'student') {
      this.setRegistrationRole(role);
    }
    this.invitedOrganizationId = params.get('organization')?.trim() ?? '';
  }

  async signInWithGoogle(): Promise<void> {
    if (this.isGoogleLoading()) return;
    this.isGoogleLoading.set(true);
    try {
      const role = this.selectedRole;
      const accountType = role === 'organization' ? 'organization' : 'user';
      this.session.patch({
        pendingRoleIntent: role === 'student' || role === 'teacher' ? role : null,
      });
      await this.oauthService.signInWithGoogle(accountType);
    } catch (error: any) {
      this.isGoogleLoading.set(false);
      this.commonService.openToaster({
        message: error?.message || 'Unable to start Google sign-in. Please try again.',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    }
  }

  navigateLogin() {
    this.router.navigate(['/login']);
  }

  private applyBrand(branding: AppBranding): void {
    this.brandLogo.set(this.brandingService.displayLogoUrl(branding));
    this.appName.set(branding.appName);
    this.tagline.set(branding.tagline);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
}
