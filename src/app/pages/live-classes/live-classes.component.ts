import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import {
  ILiveClassAttendance,
  IManagedLiveClass,
  LiveClassStatus,
} from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';

type TimeFilter = 'upcoming' | 'past' | 'all';

interface AttendancePanel {
  classId: string;
  loading: boolean;
  error: string | null;
  rows: ILiveClassAttendance[];
}

/**
 * Live classes hub (`/live-classes`, also the target of scheduling
 * notifications). Learners see their upcoming/live classes; org admins and
 * instructors see every class they manage with lifecycle actions and per-class
 * attendance. Scheduling stays on the course page (Live classes section);
 * joining opens the in-app classroom. All access is enforced server-side.
 */
@Component({
  selector: 'app-live-classes',
  imports: [DatePipe, RouterLink],
  templateUrl: './live-classes.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveClassesComponent implements OnInit {
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly isManager = this.commonService.adminRoleType.includes(
    this.commonService.loginedUserInfo?.role ?? ''
  );

  readonly classes = signal<IManagedLiveClass[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly timeFilter = signal<TimeFilter>('upcoming');
  readonly busyId = signal<string | null>(null);
  readonly attendance = signal<AttendancePanel | null>(null);

  readonly visible = computed(() => {
    const filter = this.timeFilter();
    const list = this.classes();
    if (filter === 'all') return list;
    return list.filter((c) => (filter === 'upcoming') === this.isUpcoming(c));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const userId = this.commonService.loginedUserInfo?.id ?? '';
    if (!this.isManager && !userId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const source$ = this.isManager ? this.facade.loadManaged() : this.facade.loadUpcoming(userId);
    source$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (classes) => {
        this.classes.set(classes);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.message || 'Could not load live classes');
        this.loading.set(false);
      },
    });
  }

  setTimeFilter(value: string): void {
    this.timeFilter.set(value === 'past' || value === 'all' ? value : 'upcoming');
  }

  setStatus(liveClass: IManagedLiveClass, status: LiveClassStatus): void {
    if (this.busyId()) return;
    this.busyId.set(liveClass.id);
    this.facade
      .setStatus(liveClass.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.classes.update((list) =>
            list.map((c) => (c.id === updated.id ? { ...c, ...updated, courseTitle: c.courseTitle } : c))
          );
        },
        error: (err) => {
          this.busyId.set(null);
          this.commonService.openToaster({
            message: err?.message || 'Could not update the class',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  toggleAttendance(liveClass: IManagedLiveClass): void {
    if (this.attendance()?.classId === liveClass.id) {
      this.attendance.set(null);
      return;
    }
    this.attendance.set({ classId: liveClass.id, loading: true, error: null, rows: [] });
    this.facade
      .loadAttendance(liveClass.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.patchAttendance(liveClass.id, { loading: false, rows }),
        error: (err) =>
          this.patchAttendance(liveClass.id, {
            loading: false,
            error: err?.message || 'Could not load attendance',
          }),
      });
  }

  canJoin(liveClass: IManagedLiveClass): boolean {
    return liveClass.status === 'scheduled' || liveClass.status === 'live';
  }

  learnerName(userId: string): string {
    const user = this.commonService.allUsersList.find((u) => u.id === userId);
    const name = user ? user.name || [user.first_name, user.last_name].filter(Boolean).join(' ') : '';
    return name || user?.contact?.email || `Learner ${userId.slice(0, 8)}`;
  }

  minutes(totalSeconds: number): number {
    return Math.round(totalSeconds / 60);
  }

  private isUpcoming(liveClass: IManagedLiveClass): boolean {
    if (liveClass.status === 'live') return true;
    if (liveClass.status !== 'scheduled') return false;
    const end = new Date(liveClass.scheduledEnd || liveClass.scheduledStart).getTime();
    return Number.isNaN(end) || end >= Date.now();
  }

  private patchAttendance(classId: string, patch: Partial<AttendancePanel>): void {
    this.attendance.update((panel) => (panel?.classId === classId ? { ...panel, ...patch } : panel));
  }
}
