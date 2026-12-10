import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonService } from 'src/app/shared/services/common.service';
import { IConfirmOptions, IModelInfo } from '../common-dialog/model/popupmodel';

/**
 * Confirm dialog rendered inside the shared CommonDialog host. Opened through
 * `CommonService.openConfirm`, which resolves with the user's choice. The host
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
  private commonService = inject(CommonService);

  get options(): IConfirmOptions {
    return (this.popupModelInfo?.data ?? { message: '' }) as IConfirmOptions;
  }

  confirm(): void {
    this.commonService.settleConfirm(true);
    this.commonService.closePopupModel(true);
  }

  cancel(): void {
    this.commonService.settleConfirm(false);
    this.commonService.closePopupModel(false);
  }
}
