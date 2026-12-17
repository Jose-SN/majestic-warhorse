import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherStudentMapFacade } from '@shared-services/store/teacher-student-map/teacher-student-map.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import {
  RosterDisplayService,
  RosterDisplayUser,
} from '@shared-services/api-service/roster-display.service';
import { ApproveTeacherService } from '../approval-list/approve-teacher.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import {
  AssignContext,
  PeopleAssignPanelComponent,
} from '@web-app/components/people-assign-panel/people-assign-panel.component';
import { initials, plural } from '../learning-shared/person.utils';
import {
  avatarTone,
  matchesRosterSearch,
  rosterEmail,
  rosterName,
} from '@web-app/shared/utils/roster-user.util';

export type PeopleTab = 'teachers' | 'students';
/** '' = all statuses. */
export type PeopleStatusFilter = '' | 'pending' | 'active' | 'suspended';

interface StatusOption {
  value: PeopleStatusFilter;
  label: string;
}

/**
 * People screen (`/people/:tab`): a directory of teachers or students beside an
 * inspector for the selected person. The inspector approves, suspends and
 * reassigns. Both rosters load once with every status, so the role toggle and
 * status filter switch instantly and the counts stay in step.
 */
@Component({
  selector: 'app-people',
  standalone: true,
  imports: [PeopleAssignPanelComponent],
  templateUrl: './people.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeopleComponent implements OnInit, OnDestroy {
  readonly activeTab = signal<PeopleTab>('teachers');
  readonly statusFilter = signal<PeopleStatusFilter>('');
  readonly teachers = signal<RosterDisplayUser[]>([]);
  readonly students = signal<RosterDisplayUser[]>([]);
  readonly loading = signal(true);
  readonly searchText = signal('');
  readonly approvingIds = signal<string[]>([]);
  readonly selectedId = signal<string | null>(null);
  /** Number of assignments per person id (a teacher's students, a student's teachers). */
  private readonly assignmentCounts = signal<Map<string, number>>(new Map());

  readonly statusOptions: StatusOption[] = [
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'active', label: 'Active' },
    { value: 'suspended', label: 'Suspended' },
  ];

  readonly initials = initials;
  readonly avatarTone = avatarTone;
  readonly rosterName = rosterName;
  readonly rosterEmail = rosterEmail;

  /** Everyone on the active tab, before the status and search filters. */
  readonly tabRows = computed(() => (this.activeTab() === 'teachers' ? this.teachers() : this.students()));

  readonly pendingCount = computed(() => this.tabRows().filter((user) => this.isPending(user)).length);

  readonly rows = computed(() => {
    const status = this.statusFilter();
    const term = this.searchText();
    return this.tabRows().filter(
      (user) => (!status || this.getStatus(user) === status) && matchesRosterSearch(user, term)
    );
  });

  /** The person in the inspector: the chosen one, else the first row. */
  readonly selected = computed(() => {
    const rows = this.rows();
    return rows.find((user) => this.getId(user) === this.selectedId()) ?? rows[0] ?? null;
  });

  /** The opposite roster, for the assignment panel. */
  readonly candidates = computed(() => (this.activeTab() === 'teachers' ? this.students() : this.teachers()));

  readonly assignContext = computed<AssignContext | null>(() => {
    const user = this.selected();
    return user && this.getStatus(user) === 'active'
      ? { user, kind: this.activeTab() === 'teachers' ? 'teacher' : 'student' }
      : null;
  });

  private destroy$ = new Subject<void>();
  private rosterLoaded = false;

  constructor(
    private session: SessionFacade,
    public commonService: CommonService,
    private dashboardService: DashboardService,
    private rosterDisplay: RosterDisplayService,
    private approveService: ApproveTeacherService,
    private teacherStudentMap: TeacherStudentMapFacade,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  get loginedUserPrivilege(): string {
    return this.commonService.loginedUserInfo?.role || '';
  }

  /** Only organization admins see the teachers list and can approve. */
  get showTeachersTab(): boolean {
    return this.loginedUserPrivilege === 'organization';
  }

  get canApprove(): boolean {
    return this.loginedUserPrivilege === 'organization';
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const tab = params.get('tab') as PeopleTab | null;
      const defaultTab = this.getDefaultTab();

      if (!tab) {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.people, defaultTab], { replaceUrl: true });
        return;
      }
      if (tab === 'teachers' && !this.showTeachersTab) {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.people, defaultTab], { replaceUrl: true });
        return;
      }
      if (tab !== 'teachers' && tab !== 'students') {
        void this.router.navigate([DASHBOARD_NAV_ROUTES.people, defaultTab], { replaceUrl: true });
        return;
      }

      this.activeTab.set(tab);
      this.selectedId.set(null);
      if (!this.rosterLoaded) {
        this.rosterLoaded = true;
        void this.loadRoster();
      }
    });

    this.commonService
      .getCommonSearchText()
      .pipe(takeUntil(this.destroy$))
      .subscribe((searchText) => this.searchText.set(searchText));

    // User list backs the roster name/email/avatar lookups.
    this.dashboardService.getAllUsers();
  }

  setTab(tab: PeopleTab): void {
    if ((tab === 'teachers' && !this.showTeachersTab) || this.activeTab() === tab) {
      return;
    }
    void this.router.navigate([DASHBOARD_NAV_ROUTES.people, tab]);
  }

  setStatusFilter(value: PeopleStatusFilter): void {
    this.statusFilter.set(value);
  }

  select(user: RosterDisplayUser): void {
    this.selectedId.set(this.getId(user));
  }

  private getDefaultTab(): PeopleTab {
    return this.showTeachersTab ? 'teachers' : 'students';
  }

  /** Both rosters (every status) plus the assignment counts. */
  private async loadRoster(): Promise<void> {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.teachers.set([]);
      this.students.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    try {
      const [teachers, students, relationships] = await Promise.all([
        this.showTeachersTab ? this.rosterDisplay.loadTeachers(orgId, '') : Promise.resolve([]),
        this.rosterDisplay.loadStudents(orgId, ''),
        this.teacherStudentMap.loadRelationships(true).catch(() => []),
      ]);
      this.teachers.set(teachers);
      this.students.set(students);
      this.assignmentCounts.set(this.countAssignments(relationships));
    } catch {
      this.teachers.set([]);
      this.students.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private countAssignments(relationships: unknown[]): Map<string, number> {
    const counts = new Map<string, number>();
    const bump = (id: unknown) => {
      if (typeof id === 'string' && id) counts.set(id, (counts.get(id) ?? 0) + 1);
    };
    for (const rel of relationships as Record<string, unknown>[]) {
      bump(rel['teacher_id'] ?? rel['teacherId']);
      bump(rel['student_id'] ?? rel['studentId']);
    }
    return counts;
  }

  /** Refresh only the assignment counts, after the inspector saves. */
  async onAssignmentsSaved(): Promise<void> {
    const relationships = await this.teacherStudentMap.loadRelationships(true).catch(() => []);
    this.assignmentCounts.set(this.countAssignments(relationships));
  }

  // --- row display helpers ---

  getId(user: RosterDisplayUser): string {
    return user.id || user.rosterRowId || '';
  }

  /** The image to show, or '' when the person has none (an initials tile is used). */
  getAvatar(user: RosterDisplayUser): string {
    const raw = this.commonService.decodeUrl((user.profileImage || user.profile_image) ?? '') as string;
    return raw?.trim() ? raw : '';
  }

  getStatus(user: RosterDisplayUser): string {
    return (user.status as string) || 'active';
  }

  getStatusLabel(user: RosterDisplayUser): string {
    const status = this.getStatus(user);
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  statusTone(user: RosterDisplayUser): string {
    switch (this.getStatus(user)) {
      case 'active':
        return 'bg-cat-green-soft text-cat-green-fg';
      case 'pending':
        return 'bg-highlight-soft text-content';
      default:
        return 'bg-live-soft text-live-strong';
    }
  }

  isPending(user: RosterDisplayUser): boolean {
    return this.getStatus(user) === 'pending';
  }

  isApproving(user: RosterDisplayUser): boolean {
    return this.approvingIds().includes(user.rosterRowId || '');
  }

  /** "18 students" for a teacher, "2 teachers" for a student. */
  assignedLabel(user: RosterDisplayUser): string {
    const count = this.assignmentCounts().get(user.id || '') ?? 0;
    return this.activeTab() === 'teachers' ? plural(count, 'student') : plural(count, 'teacher');
  }

  hasAssignments(user: RosterDisplayUser): boolean {
    return (this.assignmentCounts().get(user.id || '') ?? 0) > 0;
  }

  roleLabel(): string {
    return this.activeTab() === 'teachers' ? 'Organization instructor' : 'Enrolled student';
  }

  // --- actions ---

  suspend(user: RosterDisplayUser): void {
    this.setStatus(user, 'suspended', 'Suspended');
  }

  reactivate(user: RosterDisplayUser): void {
    this.setStatus(user, 'active', 'Reactivated');
  }

  private setStatus(
    user: RosterDisplayUser,
    status: 'active' | 'suspended',
    successLabel: string
  ): void {
    const rosterRowId = user.rosterRowId || '';
    if (!rosterRowId || !this.canApprove || this.isApproving(user)) {
      return;
    }
    this.approvingIds.update((list) => [...list, rosterRowId]);
    const req$ =
      this.activeTab() === 'teachers'
        ? this.approveService.setTeacherStatus(rosterRowId, status)
        : this.approveService.setStudentStatus(rosterRowId, status);
    req$.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.clearApproving(rosterRowId);
        this.commonService.openToaster({
          message: successLabel,
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
        void this.loadRoster();
      },
      error: () => {
        this.clearApproving(rosterRowId);
        this.commonService.openToaster({
          message: 'Could not update user status',
          messageType: TOASTER_MESSAGE_TYPE.ERROR,
        });
      },
    });
  }

  approve(user: RosterDisplayUser): void {
    const rosterRowId = user.rosterRowId || '';
    if (!rosterRowId || !this.canApprove || this.isApproving(user)) {
      return;
    }

    this.approvingIds.update((list) => [...list, rosterRowId]);

    const approve$ =
      this.activeTab() === 'teachers'
        ? this.approveService.approveTeachers([rosterRowId])
        : this.approveService.approveStudents([rosterRowId], [
            {
              rosterRowId,
              email: rosterEmail(user),
              name: rosterName(user),
            },
          ]);

    approve$.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.clearApproving(rosterRowId);
        this.commonService.openToaster({
          message: this.activeTab() === 'teachers' ? 'Teacher approved!' : 'Student approved!',
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
        void this.loadRoster();
      },
      error: () => {
        this.clearApproving(rosterRowId);
        this.commonService.openToaster({
          message: 'Error while approving, please try again',
          messageType: TOASTER_MESSAGE_TYPE.ERROR,
        });
      },
    });
  }

  private clearApproving(rosterRowId: string): void {
    this.approvingIds.update((list) => list.filter((id) => id !== rosterRowId));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
