import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-under-construction',
    imports: [],
    templateUrl: './under-construction.component.html',
    styleUrl: './under-construction.component.scss'
})
export class UnderConstructionComponent {}
