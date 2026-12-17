import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';

import { Router } from '@angular/router';
import { OAuthService } from '@web-app/core/auth/oauth.service';
import { LoaderComponent } from '@web-app/shared/loader/loader.component';

@Component({
  selector: 'app-auth-callback',
  imports: [LoaderComponent],
  templateUrl: './auth-callback.component.html',
  styleUrl: './auth-callback.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCallbackComponent implements OnInit {
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  constructor(
    private oauthService: OAuthService,
    private router: Router
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.oauthService.handleGoogleCallback();
    } catch (error: any) {
      this.loading.set(false);
      this.errorMessage.set(
        error?.message || 'Something went wrong while signing you in. Please try again.'
      );
    }
  }

  backToLogin(): void {
    this.router.navigate(['/login']);
  }
}
