import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { SessionFacade } from 'src/app/store/session/session.facade';

interface InviteLink {
  role: 'teacher' | 'student';
  label: string;
  hint: string;
  url: string;
}

/**
 * Sign-up links for an organization. Someone who signs up through one asks to join
 * as that role; an admin approves the request on the People screen.
 */
@Component({
  selector: 'app-org-invite',
  imports: [RouterLink],
  templateUrl: './org-invite.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrgInviteComponent {
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);

  readonly peopleRoute = DASHBOARD_NAV_ROUTES.people;

  readonly links = computed<InviteLink[]>(() => {
    const organizationId = this.session.organizationId();
    if (!organizationId) return [];
    const build = (role: 'teacher' | 'student') =>
      `${window.location.origin}/signup?organization=${encodeURIComponent(organizationId)}&role=${role}`;
    return [
      {
        role: 'teacher',
        label: 'Invite teachers',
        hint: 'They ask to teach here. You approve before they can create courses.',
        url: build('teacher'),
      },
      {
        role: 'student',
        label: 'Invite students',
        hint: 'They ask to join as students. You approve, then assign teachers.',
        url: build('student'),
      },
    ];
  });

  async copy(link: InviteLink): Promise<void> {
    try {
      await navigator.clipboard.writeText(link.url);
      this.notify(`${link.label} link copied.`);
    } catch {
      this.notify('Could not copy the link. Select it and copy by hand.', true);
    }
  }

  private notify(message: string, isError = false): void {
    this.commonService.openToaster({
      message,
      messageType: isError ? TOASTER_MESSAGE_TYPE.ERROR : TOASTER_MESSAGE_TYPE.SUCCESS,
    });
  }
}
