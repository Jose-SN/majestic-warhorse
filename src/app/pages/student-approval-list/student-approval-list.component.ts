import { ChangeDetectionStrategy, Component, HostBinding, OnDestroy, OnInit, input, signal } from '@angular/core';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { Subject, takeUntil } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import {
  RosterDisplayUser,
  RosterDisplayService,
} from 'src/app/services/api-service/roster-display.service';
import { SearchFilterPipe } from 'src/app/shared/pipes/search-filter.pipe';
import { ApproveTeacherService } from '../approval-list/approve-teacher.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

@Component({
  selector: 'app-student-approval-list',
  imports: [SearchFilterPipe],
  templateUrl: './student-approval-list.component.html',
  styleUrl: './student-approval-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentApprovalListComponent implements OnInit, OnDestroy {
  readonly embedded = input(false);
  @HostBinding('class.approval-grid-page-host--embedded')
  get isEmbeddedHost(): boolean {
    return this.embedded();
  }

  readonly searchText = signal('');
  readonly studentsList = signal<RosterDisplayUser[]>([]);
  readonly selectedStudents = signal<string[]>([]);
  readonly displayedCount = signal(0);
  readonly rosterLoading = signal(true);
  private destroy$ = new Subject<void>();
  private filteredStudents: RosterDisplayUser[] = [];

  constructor(
    private session: SessionFacade,
    public commonService: CommonService,
    private dashboardService: DashboardService,
    private approveTeacherService: ApproveTeacherService,
    private rosterDisplay: RosterDisplayService
  ) {
    this.commonService
      .getCommonSearchText()
      .pipe(takeUntil(this.destroy$))
      .subscribe((searchText) => {
        this.searchText.set(searchText);
        this.updateDisplayedCount();
      });
  }

  ngOnInit(): void {
    void this.loadPendingStudents();
    this.dashboardService.getAllUsers();
  }

  getRosterRowId(student: RosterDisplayUser): string {
    return student.rosterRowId || '';
  }

  getStudentId(student: RosterDisplayUser): string {
    return this.getRosterRowId(student);
  }

  getStudentName(student: RosterDisplayUser): string {
    const first = student.firstName || student.first_name || '';
    const last = student.lastName || student.last_name || '';
    return `${first} ${last}`.trim() || 'Student';
  }

  getStudentEmail(student: RosterDisplayUser): string {
    return student.contact?.email || student.email || '';
  }

  getStudentAvatar(student: RosterDisplayUser): string {
    return this.commonService.decodeUrl(
      (student.profileImage || student.profile_image) ?? ''
    ) as string;
  }

  getNodeId(student: RosterDisplayUser): string {
    const id = student.id || student.rosterRowId || '';
    if (!id) {
      return '#MX-0000';
    }
    const token = String(id)
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase();
    return `#MX-${token.slice(-4).padStart(4, '0')}`;
  }

  isStudentSelected(student: RosterDisplayUser): boolean {
    return this.selectedStudents().includes(this.getStudentId(student));
  }

  onStudentSelect(student: RosterDisplayUser, currentTarget: EventTarget | null) {
    const isChecked = (currentTarget as HTMLInputElement)?.checked ?? false;
    const rosterRowId = this.getRosterRowId(student);
    if (!rosterRowId) {
      return;
    }
    if (isChecked) {
      this.selectedStudents.update((list) =>
        list.includes(rosterRowId) ? list : [...list, rosterRowId]
      );
    } else {
      this.selectedStudents.update((list) => list.filter((id) => id !== rosterRowId));
    }
  }

  selectAllVisible(): void {
    const visibleIds = this.filteredStudents
      .map((student) => this.getStudentId(student))
      .filter((id) => !!id);
    this.selectedStudents.update((list) => [...new Set([...list, ...visibleIds])]);
  }

  clearSelection(): void {
    this.selectedStudents.set([]);
  }

  async loadPendingStudents(): Promise<void> {
    this.rosterLoading.set(true);
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.studentsList.set([]);
      this.rosterLoading.set(false);
      this.updateDisplayedCount();
      return;
    }

    try {
      this.studentsList.set(await this.rosterDisplay.loadStudents(orgId, 'pending'));
    } catch {
      this.studentsList.set([]);
    } finally {
      this.rosterLoading.set(false);
      this.updateDisplayedCount();
    }
  }

  private updateDisplayedCount(): void {
    this.filteredStudents = this.filterStudents(this.studentsList(), this.searchText());
    this.displayedCount.set(this.filteredStudents.length);
  }

  private filterStudents(students: RosterDisplayUser[], searchText: string): RosterDisplayUser[] {
    const term = searchText?.trim().toLowerCase() ?? '';
    if (!term) {
      return students;
    }
    return students.filter((student) => {
      const fullName =
        `${student.firstName || student.first_name || ''} ${student.lastName || student.last_name || ''}`
          .trim()
          .toLowerCase();
      return fullName.includes(term);
    });
  }

  approveStudents() {
    if (!this.selectedStudents().length) return;

    const selectedStudents = this.selectedStudents();
    const recipients = this.studentsList()
      .filter((student) => selectedStudents.includes(this.getRosterRowId(student)))
      .map((student) => ({
        rosterRowId: this.getRosterRowId(student),
        email: this.getStudentEmail(student),
        name: this.getStudentName(student),
      }));

    this.approveTeacherService
      .approveStudents(selectedStudents, recipients)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.selectedStudents.set([]);
          void this.loadPendingStudents();
          this.commonService.openToaster({
            message: 'Students approved successfully!',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
        },
        error: () => {
          this.commonService.openToaster({
            message: 'Error while approving students!',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
