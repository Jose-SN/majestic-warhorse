import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AccountSettingsComponent } from '../account-settings/account-settings.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-edit-account',
    imports: [AccountSettingsComponent],
    templateUrl: './edit-account.component.html',
    styleUrl: './edit-account.component.scss'
})
export class EditAccountComponent {}
