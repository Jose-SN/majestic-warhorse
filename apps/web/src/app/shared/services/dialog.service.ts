import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { IConfirmOptions, IModelInfo } from '@shared-ui';
import { COMPONENT_NAME } from '@web-app/constants/popup-constants';

/**
 * Opens and closes the app-level dialog that `AppComponent` hosts. Web only:
 * it depends on `@shared-ui`, so it lives in the app and not in shared-services.
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly open$ = new Subject<IModelInfo>();
  private readonly close$ = new Subject<boolean>();
  /** Pending resolver for the current confirm dialog, if one is open. */
  private confirmResolver?: (result: boolean) => void;

  openPopupModel(modalInfo: IModelInfo): void {
    this.open$.next(modalInfo);
  }

  getOpenpopupModelHandle() {
    return this.open$.asObservable();
  }

  closePopupModel(close: boolean): void {
    this.close$.next(close);
  }

  closePopupModelHandle() {
    return this.close$.asObservable();
  }

  /**
   * Open the shared confirm dialog and resolve with the user's choice.
   * Replaces native `window.confirm` so confirmations match the app's dialog.
   */
  openConfirm(options: IConfirmOptions): Promise<boolean> {
    // Settle any dialog still pending (defensive) before opening a new one.
    this.settleConfirm(false);
    return new Promise<boolean>((resolve) => {
      this.confirmResolver = resolve;
      this.openPopupModel({
        data: options,
        title: options.title ?? 'Please confirm',
        componentName: COMPONENT_NAME.CONFIRM,
      });
    });
  }

  /** Resolve the open confirm dialog once; later calls are a no-op until the next open. */
  settleConfirm(result: boolean): void {
    const resolver = this.confirmResolver;
    this.confirmResolver = undefined;
    resolver?.(result);
  }
}
