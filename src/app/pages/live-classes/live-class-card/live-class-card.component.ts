import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IManagedLiveClass, LiveClassStatus } from 'src/app/services/api-service/live-classes-api.service';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';

/** One live class: details, Join, and lifecycle actions for managers. Extra content is projected below. */
@Component({
  selector: 'app-live-class-card',
  imports: [DatePipe, NgTemplateOutlet, RouterLink],
  templateUrl: './live-class-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full [--ds-btn-height:38px]' },
})
export class LiveClassCardComponent {
  readonly liveClass = input.required<IManagedLiveClass>();
  readonly hostName = input('');
  readonly isManager = input(false);
  readonly busy = input(false);
  readonly attendanceOpen = input(false);
  readonly featured = input<'live' | 'next' | null>(null);

  readonly statusChange = output<LiveClassStatus>();
  readonly attendanceToggle = output<void>();

  readonly routes = DASHBOARD_NAV_ROUTES;

  canJoin(): boolean {
    const { status } = this.liveClass();
    return status === 'scheduled' || status === 'live';
  }
}
