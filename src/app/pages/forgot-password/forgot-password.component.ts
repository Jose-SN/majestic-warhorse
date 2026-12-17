import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, signal } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { FormValidators } from 'src/app/shared/form-validators';
import { ForgotPasswordService } from './forgot-password.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { BrandingService } from 'src/app/core/branding/branding.service';
import { AppBranding } from 'src/app/core/branding/branding.model';

@Component({
    selector: 'app-forgot-password',
    imports: [FormsModule, ReactiveFormsModule],
    templateUrl: './forgot-password.component.html',
    styleUrl: './forgot-password.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForgotPasswordComponent implements OnInit, OnDestroy {
  public isFieldInvalid: (arg1: FormGroup, arg2: string) => boolean | undefined;
  public getPasswordError: (arg1: FormGroup, arg2: string) => boolean;
  public isPasswordMismatch: (arg1: FormGroup, arg2: string, arg3: string) => boolean | null;
  public resetPasswordForm!: FormGroup;
  public otpForm!: FormGroup;
  private formValidator = new FormValidators();
  private destroy$ = new Subject<void>();
  readonly showOtpSection = signal(false);
  public heroTransform = 'scale(1.05)';
  private selectedAccountType: string = 'user';
  readonly brandLogo = signal('');
  readonly appName = signal('');
  readonly tagline = signal('');

  constructor(
    private formGroup: FormBuilder,
    private router: Router,
    private forgotPasswordService: ForgotPasswordService,
    private commonService: CommonService,
    private brandingService: BrandingService,
  ) {
    this.resetPasswordForm = this.formGroup.group({
      accountType: ['user', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: [
        '',
        [Validators.required, Validators.minLength(6), this.formValidator.customPasswordValidator],
      ],
      confirmPassword: ['', [Validators.required]],
    });
    this.otpForm = this.formGroup.group({
      email: ['', [Validators.required, Validators.email]],
      userId: ['', [Validators.required]],
      otp: ['', [Validators.required]],
      password: ['', Validators.required]
    });
    this.isFieldInvalid = this.formValidator.isFieldInvalid;
    this.getPasswordError = this.formValidator.getPasswordError;
    this.isPasswordMismatch = this.formValidator.isPasswordMismatch;
  }

  ngOnInit(): void {
    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((b) => this.applyBrand(b));
    this.applyBrand(this.brandingService.branding);
  }

  private applyBrand(branding: AppBranding): void {
    this.brandLogo.set(this.brandingService.displayLogoUrl(branding));
    this.appName.set(branding.appName);
    this.tagline.set(branding.tagline);
  }

  onSubmit() {
    if (this.resetPasswordForm.valid) {
      const resetPasswordForm = { ...this.resetPasswordForm.value };
      const accountType = resetPasswordForm.accountType || 'user';
      this.selectedAccountType = accountType;
      delete resetPasswordForm.confirmPassword;
      delete resetPasswordForm.accountType;
      this.forgotPasswordService.updatePassword(this.destroy$, resetPasswordForm, accountType).then((data: any) => {
        if (data.success) {
          this.commonService.openToaster({
            message: 'An OTP has been sent to your registered email.',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          setTimeout(() => {
            this.otpForm.get('email')?.setValue(resetPasswordForm.email);
            this.otpForm.get('email')?.disable();
            this.otpForm.get('userId')?.setValue(data.data.userId || data.data.otpData.user_id || '');
            this.otpForm.get('password')?.setValue(resetPasswordForm.password);
            this.showOtpSection.set(true);
          }, 1000);
        } else {
          this.showOtpSection.set(false);
          this.commonService.openToaster({
            message: 'Error while sending OTP.',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        }
      }).catch(() => {
        this.showOtpSection.set(false);
        this.commonService.openToaster({
          message: 'Error while updating password.',
          messageType: TOASTER_MESSAGE_TYPE.ERROR,
        });
      })
    } else {
      this.showOtpSection.set(false);
      console.error('Form is invalid');
      this.resetPasswordForm.markAllAsTouched();
    }
  }

  onSubmitOtp() {
    if (this.otpForm.valid) {
      const otpForm = this.otpForm.value;
      
      // Transform payload to match backend expectation: { email, otp, password }
      const otpPayload = {
        email: this.resetPasswordForm.get('email')?.value,
        otp: otpForm.otp,
        password: otpForm.password
      };
      
      this.forgotPasswordService.validateOtp(this.destroy$, otpPayload, this.selectedAccountType).then((otpUpdated: any) => {
        const response = JSON.parse(otpUpdated);
        if (response.success) {
          this.commonService.openToaster({
            message: 'Password successfully updated.',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          setTimeout(() => {
            this.router.navigate([`/login`]);
          }, 1000);
        } else {
          this.commonService.openToaster({
            message: 'Error while updating password.',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        }
      }).catch((error: string) => {
        const response = JSON.parse(error);
        this.commonService.openToaster({
          message: response.error,
          messageType: TOASTER_MESSAGE_TYPE.ERROR,
        });
      })
    } else {
      console.error('Form is invalid');
      this.otpForm.markAllAsTouched();
    }
  }
  gotoForgotPassword() {
    this.showOtpSection.set(false);
  }
  gotToLoginPage() {
    this.router.navigate(['/login']);
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (window.innerWidth < 1024) return;
    const xPos = (event.clientX / window.innerWidth - 0.5) * 10;
    const yPos = (event.clientY / window.innerHeight - 0.5) * 10;
    this.heroTransform = `scale(1.05) translate(${xPos}px, ${yPos}px)`;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  sendResetPassword() {
    
  }
}