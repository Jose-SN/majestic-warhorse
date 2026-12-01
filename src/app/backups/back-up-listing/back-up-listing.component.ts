import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'app-back-up-listing',
    imports: [],
    templateUrl: './back-up-listing.component.html',
    styleUrl: './back-up-listing.component.scss'
})
export class BackUpListingComponent {

}
