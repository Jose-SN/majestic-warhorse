import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-overlay',
    imports: [],
    templateUrl: './overlay.component.html',
    styleUrl: './overlay.component.scss'
})
export class OverlayComponent {

}
