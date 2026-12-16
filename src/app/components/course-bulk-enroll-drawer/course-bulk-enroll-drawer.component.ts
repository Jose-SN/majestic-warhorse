import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import {
  RosterDisplayService,
  RosterDisplayUser,
} from 'src/app/services/api-service/roster-display.service';
import { EnrollmentFacade } from 'src/app/store/enrollment/enrollment.facade';
import { IBulkEnrollResult } from 'src/app/services/api-service/enrollment-api.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * Slide-over for an instructor/admin to enrol a group of students into a course
 * in one call. Loads the organization's active students, lets the host pick a
 * set, then reports the per-row outcome (enrolled / skipped / failed) so a bad
 * id never hides the rest (acceptance: "bulk operations provide validation and
 * clear error reporting").
 */
@Component({
  selector: 'app-course-bulk-enroll-drawer',
  standalone: true,
  imports: [FormsModule, A11yModule],
  templateUrl: './course-bulk-enroll-drawer.component.html',
  styleUrl: './course-bulk-enroll-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseBulkEnrollDrawerComponent implements OnInit {
  readonly courseId = input.required<string>();
  readonly courseTitle = input<string>('');
  /** Emits true when at least one student was enrolled, false on a plain close. */
  readonly closed = output<boolean>();

  readonly candidates = signal<RosterDisplayUser[]>([]);
  readonly selectedIds = signal<string[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly searchText = signal('');
  readonly result = signal<IBulkEnrollResult | null>(null);

  private readonly session = inject(SessionFacade);
  readonly commonService = inject(CommonService);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly enrollment = inject(EnrollmentFacade);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    void this.load();
  }

  readonly filteredCandidates = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const list = this.candidates();
    if (!term) {
      return list;
    }
    return list.filter((user) => {
      const name = this.getName(user).toLowerCase();
      const email = this.getEmail(user).toLowerCase();
      return name.includes(term) || email.includes(term);
    });
  });

  private async load(): Promise<void> {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.candidates.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    try {
      const students = await this.rosterDisplay.loadStudents(orgId, 'active');
      this.candidates.set(students);
    } catch {
      this.candidates.set([]);
      this.commonService.openToaster({
        message: 'Error loading the student roster',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    } finally {
      this.loading.set(false);
    }
  }

  getId(user: RosterDisplayUser): string {
    return user.id || '';
  }

  isSelected(user: RosterDisplayUser): boolean {
    return this.selectedIds().includes(this.getId(user));
  }

  toggle(user: RosterDisplayUser): void {
    const id = this.getId(user);
    if (!id) {
      return;
    }
    this.selectedIds.update((list) =>
      list.includes(id) ? list.filter((value) => value !== id) : [...list, id]
    );
  }

  getName(user: RosterDisplayUser): string {
    const first = user.firstName || user.first_name || '';
    const last = user.lastName || user.last_name || '';
    return `${first} ${last}`.trim() || user.name?.trim() || 'Unknown';
  }

  getEmail(user: RosterDisplayUser): string {
    return user.contact?.email || user.email || '';
  }

  getAvatar(user: RosterDisplayUser): string {
    const raw = this.commonService.decodeUrl(
      (user.profileImage || user.profile_image) ?? ''
    ) as string;
    if (raw?.trim()) {
      return raw;
    }
    const label = this.getName(user);
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(label)}&background=ff6b2c&color=fff&size=128`;
  }

  /** Name for a user id, for the result lists; falls back to the id itself. */
  nameForId(userId: string): string {
    const user = this.candidates().find((candidate) => this.getId(candidate) === userId);
    return user ? this.getName(user) : userId;
  }

  enroll(): void {
    const ids = this.selectedIds();
    if (this.saving() || ids.length === 0) {
      return;
    }
    this.saving.set(true);
    this.result.set(null);
    const orgId = this.session.organizationId() || undefined;

    this.enrollment
      .bulkEnroll(this.courseId(), ids, orgId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.saving.set(false);
          this.result.set(result);
          this.commonService.openToaster({
            message: `Enrolled ${result.enrolled.length} of ${result.total} students`,
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
        },
        error: () => {
          this.saving.set(false);
          this.commonService.openToaster({
            message: 'Bulk enrolment failed, please try again',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  /** Clear a finished run to pick another set without reopening the drawer. */
  reset(): void {
    this.result.set(null);
    this.selectedIds.set([]);
  }

  close(): void {
    this.closed.emit(!!this.result()?.enrolled.length);
  }
}
