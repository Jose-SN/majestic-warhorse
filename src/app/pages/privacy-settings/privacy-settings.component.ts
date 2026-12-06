import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { PrivacyFacade } from 'src/app/store/privacy/privacy.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * Account privacy controls (GDPR): export a copy of the data this platform
 * holds for the signed-in user, and permanently erase it. Erasure requires the
 * user to type a confirmation word and then signs them out.
 */
@Component({
  selector: 'app-privacy-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './privacy-settings.component.html',
  styleUrl: './privacy-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacySettingsComponent {
  private readonly facade = inject(PrivacyFacade);
  private readonly commonService = inject(CommonService);
  private readonly logoutService = inject(LogoutService);

  readonly busy = toSignal(this.facade.busy$, { initialValue: false });
  readonly confirmOpen = signal(false);
  confirmText = '';

  private get userId(): string {
    return this.commonService.loginedUserInfo?.id ?? '';
  }

  exportData(): void {
    if (!this.userId) {
      this.toast('Please sign in first', TOASTER_MESSAGE_TYPE.ERROR);
      return;
    }
    this.facade.exportData(this.userId).subscribe({
      next: (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `my-data-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.toast('Your data has been downloaded', TOASTER_MESSAGE_TYPE.SUCCESS);
      },
      error: (err) =>
        this.toast(err?.message ?? 'Could not export your data', TOASTER_MESSAGE_TYPE.ERROR),
    });
  }

  openConfirm(): void {
    this.confirmText = '';
    this.confirmOpen.set(true);
  }

  cancelConfirm(): void {
    this.confirmOpen.set(false);
    this.confirmText = '';
  }

  get canConfirm(): boolean {
    return this.confirmText.trim().toUpperCase() === 'DELETE';
  }

  confirmDelete(): void {
    if (!this.canConfirm || !this.userId) return;
    this.facade.deleteData(this.userId).subscribe({
      next: () => {
        this.toast('Your data has been deleted', TOASTER_MESSAGE_TYPE.SUCCESS);
        this.logoutService.logOutApplication();
      },
      error: (err) =>
        this.toast(err?.message ?? 'Could not delete your data', TOASTER_MESSAGE_TYPE.ERROR),
    });
  }

  private toast(message: string, messageType: string): void {
    this.commonService.openToaster({ message, messageType });
  }
}
