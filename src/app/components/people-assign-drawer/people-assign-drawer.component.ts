import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  OnDestroy,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, firstValueFrom, of, switchMap, takeUntil } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { AssignTeacherService } from 'src/app/components/assign-teachers/assign-teacher.service';
import {
  RosterDisplayService,
  RosterDisplayUser,
} from 'src/app/services/api-service/roster-display.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * Which roster the context user belongs to. It decides the assignment
 * direction: a teacher gets students assigned to them, a student gets teachers.
 */
export type AssignKind = 'teacher' | 'student';

export interface AssignContext {
  user: RosterDisplayUser;
  kind: AssignKind;
}

/**
 * Slide-over for assigning the opposite roster to one person. Replaces the
 * former full-page Manage screens (view-assigned-teachers / -students) with the
 * same assign/unassign behavior in a drawer.
 */
@Component({
  selector: 'app-people-assign-drawer',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './people-assign-drawer.component.html',
  styleUrl: './people-assign-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeopleAssignDrawerComponent implements OnInit, OnDestroy {
  readonly context = input.required<AssignContext>();
  /** Emits true when assignments were saved, false on a plain close. */
  readonly closed = output<boolean>();

  readonly candidates = signal<RosterDisplayUser[]>([]);
  readonly selectedIds = signal<string[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly searchText = signal('');

  private initialIds: string[] = [];
  private destroy$ = new Subject<void>();

  constructor(
    private session: SessionFacade,
    public commonService: CommonService,
    private assignService: AssignTeacherService,
    private rosterDisplay: RosterDisplayService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.load();
  }

  /** The roster being picked from: students for a teacher, teachers for a student. */
  get candidateKind(): AssignKind {
    return this.context().kind === 'teacher' ? 'student' : 'teacher';
  }

  get title(): string {
    return this.context().kind === 'teacher' ? 'Assign students' : 'Assign teachers';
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
    const contextId = this.context().user.id || '';
    if (!orgId || !contextId) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    try {
      const assigned$ = (
        this.context().kind === 'teacher'
          ? this.assignService.getAssignedStudents(contextId, orgId)
          : this.assignService.getAssignedTeachers(contextId, orgId)
      ).pipe(catchError(() => of(null)));

      const [candidates, assignedResult] = await Promise.all([
        this.candidateKind === 'teacher'
          ? this.rosterDisplay.loadTeachers(orgId, 'active')
          : this.rosterDisplay.loadStudents(orgId, 'active'),
        firstValueFrom(assigned$),
      ]);

      this.candidates.set(candidates);
      const ids = this.parseAssignedIds(assignedResult);
      this.selectedIds.set([...ids]);
      this.initialIds = [...ids];
    } catch {
      this.candidates.set([]);
      this.commonService.openToaster({
        message: 'Error loading the assignment roster',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    } finally {
      this.loading.set(false);
      this.cdr.markForCheck();
    }
  }

  /** The assigned list may be ids, {teacher_id|student_id|user_id|id}, or {teacher_ids}. */
  private parseAssignedIds(result: unknown): string[] {
    const data = (result as { data?: unknown })?.data ?? result;
    if (Array.isArray(data)) {
      return data
        .map((item) => {
          if (typeof item === 'string') {
            return item.trim();
          }
          if (item && typeof item === 'object') {
            const record = item as Record<string, unknown>;
            return String(
              record['teacher_id'] || record['student_id'] || record['user_id'] || record['id'] || ''
            ).trim();
          }
          return '';
        })
        .filter((id) => !!id);
    }
    if (data && typeof data === 'object') {
      const record = data as { teacher_ids?: string[]; student_ids?: string[] };
      const ids = record.teacher_ids || record.student_ids;
      if (Array.isArray(ids)) {
        return ids.filter((id) => !!id);
      }
    }
    return [];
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

  hasChanges(): boolean {
    const selected = this.selectedIds();
    const added = selected.some((id) => !this.initialIds.includes(id));
    const removed = this.initialIds.some((id) => !selected.includes(id));
    return added || removed;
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

  get contextName(): string {
    return this.getName(this.context().user);
  }

  save(): void {
    if (this.saving() || !this.hasChanges()) {
      return;
    }
    const contextId = this.context().user.id || '';
    if (!contextId) {
      return;
    }

    this.saving.set(true);
    const selected = this.selectedIds();
    const unassign = this.initialIds.filter((id) => !selected.includes(id));

    const update$ =
      this.context().kind === 'teacher'
        ? this.saveStudentsForTeacher(contextId, selected, unassign)
        : this.saveTeachersForStudent(contextId, selected, unassign);

    update$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (result: { success?: boolean }) => {
        this.saving.set(false);
        if (result?.success) {
          this.commonService.openToaster({
            message: 'Assignments updated successfully!',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          this.closed.emit(true);
        } else {
          this.showSaveError();
        }
        this.cdr.markForCheck();
      },
      error: () => {
        this.saving.set(false);
        this.showSaveError();
        this.cdr.markForCheck();
      },
    });
  }

  private saveTeachersForStudent(studentId: string, selected: string[], unassign: string[]) {
    const payload = [
      {
        student_id: studentId,
        teacher_ids: selected,
        ...(unassign.length > 0 && { unassign_teacher_ids: unassign }),
      },
    ];
    return unassign.length > 0
      ? this.assignService
          .unassignTeachersFromStudent({ student_id: studentId, unassign_teacher_ids: unassign })
          .pipe(switchMap(() => this.assignService.assignTeachersToStudent(payload)))
      : this.assignService.assignTeachersToStudent(payload);
  }

  private saveStudentsForTeacher(teacherId: string, selected: string[], unassign: string[]) {
    const payload = [
      {
        teacher_id: teacherId,
        student_ids: selected,
        ...(unassign.length > 0 && { unassign_student_ids: unassign }),
      },
    ];
    return unassign.length > 0
      ? this.assignService
          .unassignStudentsFromTeacher({ teacher_id: teacherId, unassign_student_ids: unassign })
          .pipe(switchMap(() => this.assignService.assignStudentsToTeacher(payload)))
      : this.assignService.assignStudentsToTeacher(payload);
  }

  private showSaveError(): void {
    this.commonService.openToaster({
      message: 'Error while updating assignments, please contact your organization',
      messageType: TOASTER_MESSAGE_TYPE.ERROR,
    });
  }

  close(): void {
    this.closed.emit(false);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
