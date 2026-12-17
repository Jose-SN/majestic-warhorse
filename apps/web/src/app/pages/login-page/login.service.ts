import { Injectable } from '@angular/core';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { Subject, takeUntil } from 'rxjs';
import { PostLoginWorkflowService } from '@web-app/core/auth/post-login-workflow.service';
import { IamFacade } from '@shared-services/store/iam/iam.facade';

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  constructor(
    private session: SessionFacade,
    private iam: IamFacade,
    private commonService: CommonService,
    private postLoginWorkflow: PostLoginWorkflowService
  ) {}

  public login(
    _destroy$: Subject<void>,
    loginInfo: { accountType: string; email: string; password: string }
  ) {
    const { accountType, email, password } = loginInfo;
  void this.iam.ensureAppId().then(
      () => {
        if (String(accountType || '').toLowerCase() === 'organization') {
          this.organizationLogin(_destroy$, { email, password });
        } else {
          this.userLogin(_destroy$, { email, password });
        }
      },
      () => {
        this.loginFailed('Application not loaded. Please refresh the page and try again.');
      }
    );
  }

  private getAppId(): string | null {
    return this.iam.appId || sessionStorage.getItem('app_id');
  }

  private organizationLogin(_destroy$: Subject<void>, credentials: { email: string; password: string }) {
    const appId = this.getAppId();
    if (!appId) {
      this.commonService.openToaster({
        message: 'Application not loaded. Please refresh the page and try again.',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
      return;
    }
    this.iam
      .loginOrganization(credentials)
      .pipe(takeUntil(_destroy$))
      .subscribe({
        next: async (response) => {
          const orgData = ((response as { data?: Record<string, unknown> })?.data ??
            response) as Record<string, unknown>;
          if (orgData && (orgData['id'] || orgData['name'])) {
            const jwt = String(orgData['jwt'] || orgData['token'] || '');
            await this.postLoginWorkflow.completeLogin({
              jwt,
              loginType: 'organization',
              profile: orgData,
              authProvider: 'password',
            });
          } else {
            this.loginFailed();
          }
        },
        error: (err) => {
          this.loginFailed(this.messageFromError(err));
        },
      });
  }

  private userLogin(_destroy$: Subject<void>, credentials: { email: string; password: string }) {
    this.iam
      .loginUser(credentials)
      .pipe(takeUntil(_destroy$))
      .subscribe({
        next: async (response) => {
          const body = response as {
            success?: boolean;
            message?: string;
            data?: Record<string, unknown>;
          };
          if (body.success === false) {
            this.loginFailed(body.message || 'Please verify login credentials.');
            return;
          }
          const userExist = (body.success === true ? body.data : response) as
            | Record<string, unknown>
            | undefined;
          if (Object.keys(userExist || {}).length) {
            const jwt = String(userExist?.['jwt'] || '');
            if (!jwt) {
              this.loginFailed('Sign-in succeeded but no session token was returned. Please try again.');
              return;
            }
            const roleIntent = this.session.pendingRoleIntent() as 'teacher' | 'student' | null;
            await this.postLoginWorkflow.completeLogin({
              jwt,
              loginType: 'user',
              profile: userExist || {},
              authProvider: 'password',
              roleIntent: roleIntent ?? undefined,
            });
          } else {
            this.loginFailed(body.message);
          }
        },
        error: (err) => {
          this.loginFailed(this.messageFromError(err));
        },
      });
  }

  private messageFromError(err: unknown): string | undefined {
    if (err && typeof err === 'object') {
      const body = err as { message?: string; error?: string };
      const message = body.message || body.error;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
    return undefined;
  }

  private loginFailed(message?: string) {
    this.commonService.openToaster({
      message: message?.trim() || 'Please verify login credentials.',
      messageType: TOASTER_MESSAGE_TYPE.ERROR,
    });
    this.session.patch({ isAuthenticated: false });
  }
}
