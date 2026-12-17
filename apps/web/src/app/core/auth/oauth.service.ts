import { Injectable, NgZone } from '@angular/core';
import { injectEnvironment } from '@shared-services';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { SupabaseService } from './supabase.service';
import { IamUser, UserSyncPayload } from '@shared-services/core/auth/user-oauth.service';
import { IamOrganization, OrganizationSyncPayload } from '@shared-services/core/auth/organization-oauth.service';
import { IamFacade } from '@shared-services/store/iam/iam.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { PostLoginWorkflowService } from './post-login-workflow.service';
import { AppContextService } from '@shared-services/core/app-context.service';
import { getOAuthCallbackUrl } from './auth-redirect.util';
import { SessionFacade } from '@shared-services/store/session/session.facade';

type LoginType = 'user' | 'organization';

@Injectable({
  providedIn: 'root',
})
export class OAuthService {
  private readonly environment = injectEnvironment();

  /** Guards against double execution of the callback exchange */
  private callbackHandled = false;

  constructor(
    private supabaseService: SupabaseService,
    private iam: IamFacade,
    private postLoginWorkflow: PostLoginWorkflowService,
    private appContext: AppContextService,
    private commonService: CommonService,
    private router: Router,
    private zone: NgZone,
    private session: SessionFacade
  ) {}

  /** Guards against registering the native deep-link listener more than once. */
  private deepLinkListenerReady = false;

  /**
   * Native only: listen for the OAuth redirect deep link
   * (com.petaxai.learning://auth/callback?code=…), close the in-app browser,
   * and run the same callback exchange the web `/auth/callback` route uses.
   * Call once from AppComponent; a no-op on the web.
   */
  initDeepLinkListener(): void {
    if (!Capacitor.isNativePlatform() || this.deepLinkListenerReady) {
      return;
    }
    this.deepLinkListenerReady = true;

    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      if (!url || url.indexOf('auth/callback') === -1) {
        return;
      }
      // Capacitor events fire outside Angular's zone — re-enter so routing works.
      this.zone.run(async () => {
        try {
          await Browser.close();
        } catch {
          // No browser to close (e.g. system browser already dismissed).
        }
        try {
          await this.handleGoogleCallback(url);
        } catch (error: any) {
          this.commonService.openToaster({
            message: error?.message || 'Sign-in failed. Please try again.',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
          this.router.navigate(['/login']);
        }
      });
    });
  }

  /** Preserve app_id while clearing any previous IAM session state. */
  private clearIamSessionKeepAppId(): void {
    const appId = sessionStorage.getItem('app_id');
    const application = sessionStorage.getItem('application');
    const clientId = sessionStorage.getItem('client_id');
    this.session.patch({
      authToken: null,
      loginDetails: null,
      loginType: null,
      isAuthenticated: false,
      authProvider: null,
      organizationId: null,
      userRoles: [],
    });
    sessionStorage.removeItem('user'); // legacy stray key, not in the session slice
    if (appId) sessionStorage.setItem('app_id', appId);
    if (application) sessionStorage.setItem('application', application);
    if (clientId) sessionStorage.setItem('client_id', clientId);
  }

  /** Start the Google OAuth (PKCE) redirect flow for a user or organization sign-in. */
  async signInWithGoogle(loginType: LoginType = 'user'): Promise<void> {
    await this.appContext.ensureAppId();

    this.session.patch({
      loginType,
      socialAuthMode: 'signin',
      socialProvider: 'google',
      pendingSocialLoginType: loginType,
      pendingSocialAuthMode: 'signin',
    });

    this.clearIamSessionKeepAppId();
    this.session.patch({ loginType });

    // Allow a fresh callback each sign-in (the native app is not reloaded
    // between attempts the way a web redirect reloads the page).
    this.callbackHandled = false;

    const isNative = Capacitor.isNativePlatform();

    const { data, error } = await this.supabaseService.client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthCallbackUrl(this.environment),
        queryParams: { access_type: 'offline', prompt: 'consent' },
        // Native: we open the URL ourselves in the system browser and catch
        // the redirect via the appUrlOpen deep-link listener.
        skipBrowserRedirect: isNative,
      },
    });

    if (error || !data?.url) {
      throw new Error(error?.message || 'Unable to start Google sign-in.');
    }

    if (isNative) {
      await Browser.open({ url: data.url });
    } else {
      window.location.assign(data.url);
    }
  }

  /**
   * Handle the OAuth return: exchange code -> supabase session,
   * sync with IAM, persist JWT session, and redirect to dashboard.
   */
  async handleGoogleCallback(callbackUrl?: string): Promise<void> {
    if (this.callbackHandled) return;
    this.callbackHandled = true;

    await this.appContext.ensureAppId();

    // Native passes the deep-link URL (com.petaxai.learning://auth/callback?code=…);
    // web reads the current location's query string.
    const query = callbackUrl
      ? callbackUrl.split('?')[1] ?? ''
      : window.location.search;
    const params = new URLSearchParams(query);
    const code = params.get('code');
    if (!code) {
      throw new Error('Missing authorization code in callback URL.');
    }

    const { data: exchangeData, error: exchangeError } =
      await this.supabaseService.client.auth.exchangeCodeForSession(code);
    if (exchangeError || !exchangeData?.session) {
      throw new Error(exchangeError?.message || 'Failed to complete Google sign-in.');
    }

    const session = exchangeData.session;
    const supaUser = session.user;
    const meta: any = supaUser.user_metadata ?? {};

    const email: string = supaUser.email ?? meta.email ?? '';
    const fullName: string = meta.full_name ?? meta.name ?? '';
    const [firstName, ...rest] = fullName.trim().split(' ');
    const lastName = rest.join(' ');
    const googleId: string = meta.provider_id ?? meta.sub ?? supaUser.id;
    const supabaseUserId: string = supaUser.id;
    const accessToken: string = session.access_token;
    const avatarUrl: string = meta.avatar_url ?? meta.picture ?? '';

    if (!email) {
      throw new Error('Google account did not return an email address.');
    }

    const loginType: LoginType =
      (this.session.loginType() as LoginType) ||
      (this.session.pendingSocialLoginType() as LoginType) ||
      'user';

    const googleContext = {
      firstName: firstName || '',
      lastName: lastName || '',
      fullName,
      email,
      avatarUrl,
      supabaseUserId,
      googleId,
      accessToken,
    };

    if (loginType === 'organization') {
      await this.completeOrganizationSignIn(googleContext);
    } else {
      await this.completeUserSignIn(googleContext);
    }
  }

  /** user/get -> (if missing) user/sync -> persist session. */
  private async completeUserSignIn(ctx: {
    firstName: string;
    lastName: string;
    email: string;
    avatarUrl: string;
    supabaseUserId: string;
    googleId: string;
    accessToken: string;
  }): Promise<void> {
    // 1. Check whether the user already exists on the IAM backend.
    let iamUser: IamUser | null = await this.iam.loadUserByEmail(ctx.email);

    // 2. If not found, create the user via user/sync (find-or-create).
    if (!iamUser) {
      const payload: UserSyncPayload = {
        first_name: ctx.firstName,
        last_name: ctx.lastName,
        contact: { email: ctx.email },
        profile_image: ctx.avatarUrl,
        role: 'member',
        status: 'active',
        additional_information: {
          auth_provider: 'google',
          mode: 'signin',
          login_type: 'user',
          supabase_user_id: ctx.supabaseUserId,
          google_id: ctx.googleId,
          access_token: ctx.accessToken,
        },
      };

      const syncResponse = await this.iam.syncUser(payload);
      if (!syncResponse?.success) {
        throw new Error(syncResponse?.message || 'Failed to sync your account. Please try again.');
      }

      iamUser = syncResponse.data ?? null;
      // user/sync may only echo { id, status }; re-fetch the full profile.
      if (!iamUser?.contact?.email) {
        iamUser = (await this.iam.loadUserByEmail(ctx.email)) ?? iamUser;
      }
    }

    const user: IamUser = iamUser ?? { contact: { email: ctx.email } };
    const jwt = user.jwt ?? ctx.accessToken;
    const roleIntent = this.session.pendingRoleIntent() as 'teacher' | 'student' | null;

    await this.postLoginWorkflow.completeLogin({
      jwt,
      loginType: 'user',
      profile: user as Record<string, unknown>,
      authProvider: 'google',
      roleIntent: roleIntent ?? undefined,
    });
  }

  /** organization/get -> (if missing) organization/sync -> persist session. */
  private async completeOrganizationSignIn(ctx: {
    fullName: string;
    email: string;
    avatarUrl: string;
    supabaseUserId: string;
    googleId: string;
    accessToken: string;
  }): Promise<void> {
    // 1. Check whether the organization already exists on the IAM backend.
    let iamOrg: IamOrganization | null =
      await this.iam.loadOrganizationByEmail(ctx.email);

    // 2. If not found, create the organization via organization/sync.
    if (!iamOrg) {
      const payload: OrganizationSyncPayload = {
        name: ctx.fullName || ctx.email,
        contact: { email: ctx.email },
        profile_image: ctx.avatarUrl,
        additional_information: {
          auth_provider: 'google',
          mode: 'signin',
          login_type: 'organization',
          supabase_user_id: ctx.supabaseUserId,
          google_id: ctx.googleId,
          access_token: ctx.accessToken,
        },
      };

      const syncResponse = await this.iam.syncOrganization(payload);
      if (!syncResponse?.success) {
        throw new Error(
          syncResponse?.message || 'Failed to sync your organization. Please try again.'
        );
      }

      iamOrg = syncResponse.data ?? null;
      // organization/sync may only echo minimal fields; re-fetch the full profile.
      if (!iamOrg?.contact?.email) {
        iamOrg = (await this.iam.loadOrganizationByEmail(ctx.email)) ?? iamOrg;
      }
    }

    const org: IamOrganization = iamOrg ?? { contact: { email: ctx.email } };
    const jwt = org.jwt ?? ctx.accessToken;

    await this.postLoginWorkflow.completeLogin({
      jwt,
      loginType: 'organization',
      profile: org as Record<string, unknown>,
      authProvider: 'google',
    });
  }

  /** Sign out of Supabase and clear the app session (keeps app_id). */
  async logout(): Promise<void> {
    try {
      await this.supabaseService.client.auth.signOut();
    } catch {
      // ignore sign-out errors, still clear local session
    }
    const appId = sessionStorage.getItem('app_id');
    const application = sessionStorage.getItem('application');
    const clientId = sessionStorage.getItem('client_id');
    this.session.clear();
    sessionStorage.clear();
    if (appId) sessionStorage.setItem('app_id', appId);
    if (application) sessionStorage.setItem('application', application);
    if (clientId) sessionStorage.setItem('client_id', clientId);
    this.commonService.loginedUserInfo = undefined as any;
    this.router.navigate(['/login']);
  }
}
