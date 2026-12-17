import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { JoinCodeOwner } from '@shared-services/api-service/teacher-links-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { getErrorMessage } from '@shared-services/store/iam/iam.utils';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherLinksFacade } from '@shared-services/store/teacher-links/teacher-links.facade';

/** Join codes use letters and digits only; anything else is not a code. */
const JOIN_CODE_PATTERN = /^[A-Za-z0-9]{4,32}$/;

/**
 * Landing page for a teacher's join link (`/join/:code`). A signed-out visitor's
 * code is kept and the page is shown again after they sign in.
 */
@Component({
  selector: 'app-join-teacher',
  imports: [RouterLink],
  templateUrl: './join-teacher.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JoinTeacherComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionFacade);
  private readonly facade = inject(TeacherLinksFacade);
  private readonly commonService = inject(CommonService);

  readonly owner = signal<JoinCodeOwner | null>(null);
  readonly loading = signal(true);
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);
  private code = '';

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('code') ?? '';
    if (!JOIN_CODE_PATTERN.test(code)) {
      this.loading.set(false);
      this.error.set('This join link is not valid.');
      return;
    }
    this.code = code.toUpperCase();

    if (!this.session.isAuthenticated()) {
      this.session.setPendingJoinCode(this.code);
      void this.router.navigate(['/login']);
      return;
    }

    this.facade.resolveJoinCode(this.code).subscribe({
      next: (owner) => {
        this.owner.set(owner);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(getErrorMessage(error));
        this.loading.set(false);
      },
    });
  }

  ownerName(): string {
    const o = this.owner();
    const name = `${o?.first_name ?? ''} ${o?.last_name ?? ''}`.trim();
    return name || 'this teacher';
  }

  send(): void {
    if (this.sending()) return;
    this.sending.set(true);
    this.facade.requestLink({ joinCode: this.code }).subscribe({
      next: ({ created }) => {
        this.session.setPendingJoinCode(null);
        this.commonService.openToaster({
          message: created
            ? 'Request sent. The teacher will review it.'
            : 'You already asked this teacher.',
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
        void this.router.navigate(['/connections']);
      },
      error: (error) => {
        this.sending.set(false);
        this.error.set(getErrorMessage(error));
      },
    });
  }

  /** Drop a saved code so it is not offered again after the next login. */
  decline(): void {
    this.session.setPendingJoinCode(null);
    void this.router.navigate(['/dashboard']);
  }
}
