import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import {
  RosterDisplayService,
  RosterDisplayUser,
} from 'src/app/services/api-service/roster-display.service';
import { ApproveTeacherService } from '../approval-list/approve-teacher.service';
import { SearchFilterPipe } from 'src/app/shared/pipes/search-filter.pipe';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import {
  AssignContext,
  PeopleAssignDrawerComponent,
} from 'src/app/components/people-assign-drawer/people-assign-drawer.component';

export type PeopleTab = 'teachers' | 'students';
/** '' = all statuses. */
export type PeopleStatusFilter = '' | 'pending' | 'active' | 'suspended';

interface StatusOption {
  value: PeopleStatusFilter;
  label: string;
}

/**
 * Unified People screen. Replaces the separate Directory and Approvals pages:
 * one list per role (teachers / students) with a status filter, inline approve
 * for pending rows, and an assign drawer in place of the old Manage pages.
 */
@Component({
  selector: 'app-people',
  standalone: true,
  imports: [SearchFilterPipe, PeopleAssignDrawerComponent],
  templateUrl: './people.component.html',
  styleUrl: './people.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeopleComponent implements OnInit, OnDestroy {
  readonly activeTab = signal<PeopleTab>('teachers');
  readonly statusFilter = signal<PeopleStatusFilter>('');
  readonly rows = signal<RosterDisplayUser[]>([]);
  readonly loading = signal(true);
  readonly searchText = signal('');
  readonly approvingIds = signal<string[]>([]);
  readonly drawerContext = signal<AssignContext | null>(null);

  readonly statusOptions: StatusOption[] = [
    { value: '', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'active', label: 'Active' },
    { value: 'suspended', label: 'Suspended' },
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private session: SessionFacade,
    public commonService: CommonService,
    private dashboardService: DashboardService,
    private rosterDisplay: RosterDisplayService,
    private approveService: ApproveTeacherService,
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
      void this.loadRoster();
    });

    this.commonService
      .getCommonSearchText()
      .pipe(takeUntil(this.destroy$))
      .subscribe((searchText) => this.searchText.set(searchText));

    // User list backs the roster name/email/avatar lookups.
    this.dashboardService.getAllUsers();
  }

  setTab(tab: PeopleTab): void {
    if (tab === 'teachers' && !this.showTeachersTab) {
      return;
    }
    if (this.activeTab() === tab) {
      return;
    }
    void this.router.navigate([DASHBOARD_NAV_ROUTES.people, tab]);
  }

  setStatusFilter(value: PeopleStatusFilter): void {
    if (this.statusFilter() === value) {
      return;
    }
    this.statusFilter.set(value);
    void this.loadRoster();
  }

  private getDefaultTab(): PeopleTab {
    return this.showTeachersTab ? 'teachers' : 'students';
  }

  private async loadRoster(): Promise<void> {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.rows.set([]);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    const status = this.statusFilter();
    try {
      const list =
        this.activeTab() === 'teachers'
          ? await this.rosterDisplay.loadTeachers(orgId, status)
          : await this.rosterDisplay.loadStudents(orgId, status);
      this.rows.set(list);
    } catch {
      this.rows.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  // --- row display helpers ---

  getId(user: RosterDisplayUser): string {
    return user.id || user.rosterRowId || '';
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
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.getName(user))}&background=ff6b2c&color=fff&size=128`;
  }

  getStatus(user: RosterDisplayUser): string {
    return (user.status as string) || 'active';
  }

  getStatusLabel(user: RosterDisplayUser): string {
    const status = this.getStatus(user);
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  isPending(user: RosterDisplayUser): boolean {
    return this.getStatus(user) === 'pending';
  }

  isApproving(user: RosterDisplayUser): boolean {
    return this.approvingIds().includes(user.rosterRowId || '');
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
              email: this.getEmail(user),
              name: this.getName(user),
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

  openAssign(user: RosterDisplayUser): void {
    this.drawerContext.set({ user, kind: this.activeTab() === 'teachers' ? 'teacher' : 'student' });
  }

  onDrawerClosed(saved: boolean): void {
    this.drawerContext.set(null);
    if (saved) {
      void this.loadRoster();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
