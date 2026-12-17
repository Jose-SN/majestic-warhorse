import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DialogService } from '@web-app/shared/services/dialog.service';
import { IConfirmOptions, IModelInfo } from '@shared-ui';

/**
 * Confirm dialog rendered inside the shared CommonDialog host. Opened through
 * `DialogService.openConfirm`, which resolves with the user's choice. The host
 * sets `popupModelInfo` on this instance; its `data` carries the IConfirmOptions.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  /** Set directly by CommonDialogComponent.loadComponent when the dialog opens. */
  public popupModelInfo: IModelInfo = {} as IModelInfo;
  private dialog = inject(DialogService);

  get options(): IConfirmOptions {
    return (this.popupModelInfo?.data ?? { message: '' }) as IConfirmOptions;
  }

  confirm(): void {
    this.dialog.settleConfirm(true);
    this.dialog.closePopupModel(true);
  }

  cancel(): void {
    this.dialog.settleConfirm(false);
    this.dialog.closePopupModel(false);
  }
}
