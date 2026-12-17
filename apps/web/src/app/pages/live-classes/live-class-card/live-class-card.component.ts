import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IManagedLiveClass, LiveClassStatus } from '@web-app/services/api-service/live-classes-api.service';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';

/** One live class: details, Join, and lifecycle actions for managers. Extra content is projected below. */
@Component({
  selector: 'app-live-class-card',
  imports: [DatePipe, NgTemplateOutlet, RouterLink],
  templateUrl: './live-class-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
})
export class LiveClassCardComponent {
  readonly liveClass = input.required<IManagedLiveClass>();
  readonly hostName = input('');
  readonly isManager = input(false);
  readonly busy = input(false);
  readonly attendanceOpen = input(false);
  readonly featured = input<'live' | 'next' | null>(null);
  /** The page just copied this class's link (shows a check on the button). */
  readonly linkCopied = input(false);

  readonly statusChange = output<LiveClassStatus>();
  readonly attendanceToggle = output<void>();
  /** Featured card: save this one class to the calendar. */
  readonly calendar = output<void>();
  /** Featured card: copy the in-app class page link. */
  readonly copyLink = output<void>();

  readonly routes = DASHBOARD_NAV_ROUTES;

  canJoin(): boolean {
    const { status } = this.liveClass();
    return status === 'scheduled' || status === 'live';
  }
}
