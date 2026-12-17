import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, of, switchMap } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { AssignTeacherService } from 'src/app/components/assign-teachers/assign-teacher.service';
import { RosterDisplayUser } from 'src/app/services/api-service/roster-display.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { initials } from 'src/app/pages/learning-shared/person.utils';
import {
  avatarTone,
  matchesRosterSearch,
  rosterEmail,
  rosterName,
} from 'src/app/shared/utils/roster-user.util';

/**
 * Which roster the context user belongs to. It decides the assignment
 * direction: a teacher gets students assigned to them, a student gets teachers.
 */
export type AssignKind = 'teacher' | 'student';

export interface AssignContext {
  user: RosterDisplayUser;
  kind: AssignKind;
}

const MAX_SUGGESTIONS = 6;

/**
 * Assignment editor for one person, shown beside the People directory: search
 * the opposite roster, add people, unassign with ×, then save. The opposite
 * roster (`candidates`, every status) comes from the page; the person's
 * current assignments are fetched per person from the server.
 */
@Component({
  selector: 'app-people-assign-panel',
  imports: [FormsModule],
  templateUrl: './people-assign-panel.component.html',
  host: { class: 'flex flex-col gap-3' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeopleAssignPanelComponent {
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly assignService = inject(AssignTeacherService);
  private readonly destroyRef = inject(DestroyRef);

  readonly context = input.required<AssignContext>();
  /** The opposite roster, all statuses, so assigned people resolve to names. */
  readonly candidates = input.required<RosterDisplayUser[]>();
  /** Emits once assignments were saved. */
  readonly saved = output<void>();

  readonly selectedIds = signal<string[]>([]);
  private readonly initialIds = signal<string[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly query = signal('');

  readonly initials = initials;
  readonly rosterName = rosterName;
  readonly rosterEmail = rosterEmail;
  readonly avatarTone = avatarTone;

  /** Plural noun for what is being assigned. */
  readonly noun = computed(() => (this.context().kind === 'teacher' ? 'students' : 'teachers'));

  readonly assigned = computed(() => {
    const byId = new Map(this.candidates().map((user) => [user.id || '', user]));
    return this.selectedIds().map((id) => byId.get(id) ?? ({ id } as RosterDisplayUser));
  });

  /** Active people not yet assigned who match the search text. */
  readonly suggestions = computed(() => {
    if (!this.query().trim()) return [];
    const chosen = new Set(this.selectedIds());
    return this.candidates()
      .filter((user) => user.status === 'active' && user.id && !chosen.has(user.id))
      .filter((user) => matchesRosterSearch(user, this.query()))
      .slice(0, MAX_SUGGESTIONS);
  });

  readonly hasChanges = computed(() => {
    const selected = this.selectedIds();
    const initial = this.initialIds();
    return selected.some((id) => !initial.includes(id)) || initial.some((id) => !selected.includes(id));
  });

  private loadToken = 0;

  constructor() {
    effect(() => {
      const ctx = this.context();
      untracked(() => void this.load(ctx));
    });
  }

  add(user: RosterDisplayUser): void {
    const id = user.id;
    if (!id || this.selectedIds().includes(id)) return;
    this.selectedIds.update((list) => [...list, id]);
    this.query.set('');
  }

  /** The + Assign button adds the best match for what was typed. */
  addFirstMatch(): void {
    const first = this.suggestions()[0];
    if (first) this.add(first);
  }

  remove(user: RosterDisplayUser): void {
    this.selectedIds.update((list) => list.filter((id) => id !== user.id));
  }

  save(): void {
    if (this.saving() || !this.hasChanges()) return;
    const contextId = this.context().user.id || '';
    if (!contextId) return;

    this.saving.set(true);
    const selected = this.selectedIds();
    const unassign = this.initialIds().filter((id) => !selected.includes(id));
    const update$ =
      this.context().kind === 'teacher'
        ? this.saveStudentsForTeacher(contextId, selected, unassign)
        : this.saveTeachersForStudent(contextId, selected, unassign);

    update$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result: { success?: boolean }) => {
        this.saving.set(false);
        if (result?.success) {
          this.initialIds.set([...selected]);
          this.commonService.openToaster({
            message: 'Assignments updated successfully!',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          this.saved.emit();
        } else {
          this.showSaveError();
        }
      },
      error: () => {
        this.saving.set(false);
        this.showSaveError();
      },
    });
  }

  private async load(ctx: AssignContext): Promise<void> {
    const token = ++this.loadToken;
    const orgId = this.session.organizationId() || '';
    const contextId = ctx.user.id || '';
    this.query.set('');
    if (!orgId || !contextId) {
      this.selectedIds.set([]);
      this.initialIds.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    const assigned$ = (
      ctx.kind === 'teacher'
        ? this.assignService.getAssignedStudents(contextId, orgId)
        : this.assignService.getAssignedTeachers(contextId, orgId)
    ).pipe(catchError(() => of(null)));
    const ids = this.parseAssignedIds(await firstValueFrom(assigned$));
    if (token !== this.loadToken) return; // a newer person was selected meanwhile
    this.selectedIds.set([...ids]);
    this.initialIds.set([...ids]);
    this.loading.set(false);
  }

  /** The assigned list may be ids, {teacher_id|student_id|user_id|id}, or {teacher_ids}. */
  private parseAssignedIds(result: unknown): string[] {
    const data = (result as { data?: unknown })?.data ?? result;
    if (Array.isArray(data)) {
      return data
        .map((item) => {
          if (typeof item === 'string') return item.trim();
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
      if (Array.isArray(ids)) return ids.filter((id) => !!id);
    }
    return [];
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
}
