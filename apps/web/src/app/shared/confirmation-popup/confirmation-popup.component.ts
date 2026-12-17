import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, Input, output } from '@angular/core';

import { IConfirmationPopupConfig } from './confirmation-popup.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-confirmation-popup',
  imports: [A11yModule],
  templateUrl: './confirmation-popup.component.html',
  styleUrl: './confirmation-popup.component.scss',
})
export class ConfirmationPopupComponent {
  @Input() config: IConfirmationPopupConfig | null = null;
  readonly result = output<boolean>();

  onConfirm(): void {
    this.result.emit(true);
  }

  onCancel(): void {
    this.result.emit(false);
  }
}
