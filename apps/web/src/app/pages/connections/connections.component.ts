import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { PostLoginWorkflowService } from '@web-app/core/auth/post-login-workflow.service';
import {
  ConnectionLink,
  ConnectionPerson,
  TeacherLinkStatus,
} from '@shared-services/api-service/teacher-links-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { getErrorMessage } from '@shared-services/store/iam/iam.utils';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherLinksFacade } from '@shared-services/store/teacher-links/teacher-links.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';

const STATUS_LABEL: Record<TeacherLinkStatus, string> = {
  pending: 'Waiting for approval',
  active: 'Approved',
  rejected: 'Declined',
  suspended: 'Suspended',
  deleted: 'Removed',
};

/**
 * Teachers and students who are not in an organization find each other here.
 * A student asks a teacher by join code or search; the teacher approves, and only
 * then do that teacher's private courses open. Any user can also become a teacher.
 */
@Component({
  selector: 'app-connections',
  imports: [ReactiveFormsModule],
  templateUrl: './connections.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionsComponent {
  private readonly facade = inject(TeacherLinksFacade);
  private readonly userRole = inject(UserRoleFacade);
  private readonly postLogin = inject(PostLoginWorkflowService);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);

  readonly myTeachers = toSignal(this.facade.myTeachers$, { initialValue: [] });
  readonly studentRequests = toSignal(this.facade.studentRequests$, { initialValue: [] });
  readonly approvedStudents = toSignal(this.facade.approvedStudents$, { initialValue: [] });
  readonly discoverable = toSignal(this.facade.discoverable$, { initialValue: [] });
  readonly joinCode = toSignal(this.facade.joinCode$, { initialValue: null });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly discovering = toSignal(this.facade.discovering$, { initialValue: false });
  readonly submitting = toSignal(this.facade.submitting$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  /** Independent teachers can approve students and share a code. */
  readonly canTeach = computed(() => this.session.hasCapability('assignment.manage'));
  readonly becoming = signal(false);

  readonly codeControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(4)],
  });
  readonly searchControl = new FormControl('', { nonNullable: true });

  /** Teachers I already asked or study with. A declined teacher can be asked again. */
  private readonly linkedTeacherIds = computed(
    () =>
      new Set(
        this.myTeachers()
          .filter((l) => l.status === 'pending' || l.status === 'active')
          .map((l) => l.teacher_id)
      )
  );

  readonly joinLink = computed(() => {
    const code = this.joinCode();
    return code ? `${window.location.origin}/join/${encodeURIComponent(code)}` : '';
  });

  constructor() {
    this.facade.loadConnections();
    this.facade.discoverTeachers('');
    if (this.canTeach()) {
      this.facade.loadJoinCode();
    }
  }

  statusLabel(status: TeacherLinkStatus): string {
    return STATUS_LABEL[status] ?? status;
  }

  displayName(person: Pick<ConnectionPerson, 'first_name' | 'last_name'>): string {
    const name = `${person.first_name ?? ''} ${person.last_name ?? ''}`.trim();
    return name || 'Unnamed user';
  }

  isLinked(teacherId: string): boolean {
    return this.linkedTeacherIds().has(teacherId);
  }

  search(): void {
    this.facade.discoverTeachers(this.searchControl.value);
  }

  requestByCode(): void {
    if (this.codeControl.invalid) {
      this.codeControl.markAsTouched();
      return;
    }
    const joinCode = this.codeControl.value.trim().toUpperCase();
    this.facade.requestLink({ joinCode }).subscribe({
      next: ({ created }) => {
        this.codeControl.reset('');
        this.notify(
          created ? 'Request sent. The teacher will review it.' : 'You already asked this teacher.'
        );
      },
      error: (error) => this.notify(getErrorMessage(error), true),
    });
  }

  requestTeacher(teacherId: string): void {
    this.facade.requestLink({ teacherId }).subscribe({
      next: ({ created }) =>
        this.notify(
          created ? 'Request sent. The teacher will review it.' : 'You already asked this teacher.'
        ),
      error: (error) => this.notify(getErrorMessage(error), true),
    });
  }

  approve(link: ConnectionLink): void {
    this.facade.approve(link.id);
  }

  decline(link: ConnectionLink): void {
    this.facade.reject(link.id);
  }

  /** Cancel a request, leave a teacher, or remove a student. */
  remove(link: ConnectionLink): void {
    this.facade.removeLink(link.id);
  }

  rotateCode(): void {
    this.facade.rotateJoinCode();
  }

  async copy(text: string, what: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.notify(`${what} copied.`);
    } catch {
      this.notify(`Could not copy the ${what.toLowerCase()}. Select it and copy by hand.`, true);
    }
  }

  becomeTeacher(): void {
    if (this.becoming()) return;
    this.becoming.set(true);
    this.userRole.becomeTeacher().subscribe({
      next: async ({ created }) => {
        await this.postLogin.refreshContext();
        this.facade.loadJoinCode();
        this.becoming.set(false);
        this.notify(created ? 'You can now teach on your own.' : 'You are already a teacher.');
      },
      error: (error) => {
        this.becoming.set(false);
        this.notify(getErrorMessage(error), true);
      },
    });
  }

  private notify(message: string, isError = false): void {
    this.commonService.openToaster({
      message,
      messageType: isError ? TOASTER_MESSAGE_TYPE.ERROR : TOASTER_MESSAGE_TYPE.SUCCESS,
    });
  }
}
