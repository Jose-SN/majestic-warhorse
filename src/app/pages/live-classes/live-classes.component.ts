import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe, DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import {
  ILiveClassAttendance,
  ILiveClassReplay,
  ILiveClassResource,
  IManagedLiveClass,
  LiveClassStatus,
} from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';
import { ThemeService } from 'src/app/core/theme/theme.service';

import { LiveClassCardComponent } from './live-class-card/live-class-card.component';
import { WeekCalendarComponent } from './week-calendar/week-calendar.component';
import { ClassPrepComponent } from './class-prep/class-prep.component';
import { buildIcs, categoryPills, matchesFilter, pickFeatured, safeLink } from './live-classes.view-model';

type TimeFilter = 'upcoming' | 'past' | 'all';

const PROGRAMMES: Record<string, string> = {
  'Kids & Youth': 'child_care',
  'Sunday School': 'auto_stories',
  'Online Class': 'laptop_mac',
};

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
  imports: [DatePipe, NgTemplateOutlet, RouterLink, LiveClassCardComponent, WeekCalendarComponent, ClassPrepComponent],
  templateUrl: './live-classes.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveClassesComponent implements OnInit {
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly themeService = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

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
  /** Class whose link was last copied (its button shows a check). */
  readonly copiedId = signal<string | null>(null);

  readonly replays = signal<ILiveClassReplay[]>([]);
  readonly resources = signal<ILiveClassResource[]>([]);
  readonly category = signal<string | null>(null);
  readonly now = signal(Date.now());
  readonly search = toSignal(this.commonService.getCommonSearchText(), { initialValue: '' });
  readonly safeLink = safeLink;

  readonly pillOptions = computed(() => [
    { name: null as string | null, label: 'All classes', icon: 'grid_view' },
    ...categoryPills([...this.classes(), ...this.replays()], Object.keys(PROGRAMMES)).map((name) => ({
      name: name as string | null,
      label: name,
      icon: PROGRAMMES[name] ?? 'label',
    })),
  ]);
  readonly liveCount = computed(() => this.classes().filter((c) => c.status === 'live').length);
  readonly laterToday = computed(() => {
    const now = this.now();
    const today = new Date(now).toDateString();
    return this.classes().filter((c) => {
      const start = new Date(c.scheduledStart);
      return c.status === 'scheduled' && start.getTime() > now && start.toDateString() === today;
    }).length;
  });

  /** Ignores search and pills, so the "Before class" resources stay put while filtering. */
  readonly next = computed(() => pickFeatured(this.classes(), this.now()));
  readonly featured = computed(() =>
    pickFeatured(this.classes().filter((c) => this.matches(c, c.createdBy)), this.now())
  );

  readonly visible = computed(() => {
    const filter = this.timeFilter();
    const featuredId = this.featured()?.liveClass.id;
    return this.classes().filter(
      (c) =>
        c.id !== featuredId &&
        (filter === 'all' || (filter === 'upcoming') === this.isUpcoming(c)) &&
        this.matches(c, c.createdBy)
    );
  });

  readonly visibleReplays = computed(() => this.replays().filter((r) => this.matches(r, r.hostId)));

  ngOnInit(): void {
    this.load();
    this.loadReplays();
  }

  load(): void {
    const userId = this.commonService.loginedUserInfo?.id ?? '';
    if (!this.isManager && !userId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.now.set(Date.now());
    const source$ = this.isManager ? this.facade.loadManaged() : this.facade.loadUpcoming(userId);
    source$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (classes) => {
        this.classes.set(classes);
        this.loading.set(false);
        this.loadResources();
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
            list.map((c) => (c.id === updated.id ? { ...c, ...updated, courseTitle: c.courseTitle, courseCategory: c.courseCategory } : c))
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

  /** '' when the user is not in the list loaded at login. */
  hostName(userId: string | null | undefined): string {
    const user = this.commonService.allUsersList.find((u) => u.id === userId);
    return user ? user.name || [user.first_name, user.last_name].filter(Boolean).join(' ') : '';
  }

  learnerName(userId: string): string {
    const email = this.commonService.allUsersList.find((u) => u.id === userId)?.contact?.email;
    return this.hostName(userId) || email || `Learner ${userId.slice(0, 8)}`;
  }

  addToCalendar(): void {
    this.downloadIcs(this.classes(), 'live-classes.ics');
  }

  addClassToCalendar(liveClass: IManagedLiveClass): void {
    this.downloadIcs([liveClass], 'live-class.ics');
  }

  /** Copies the in-app class page (access is checked there), never the meeting URL. */
  copyClassLink(liveClass: IManagedLiveClass): void {
    const url = this.document.location.origin + this.routes.liveClassFor(liveClass.id);
    const clipboard = this.document.defaultView?.navigator.clipboard;
    const failed = () =>
      this.commonService.openToaster({ message: 'Could not copy the link', messageType: TOASTER_MESSAGE_TYPE.ERROR });
    if (!clipboard) {
      failed();
      return;
    }
    clipboard.writeText(url).then(() => this.copiedId.set(liveClass.id), failed);
  }

  setSearch(value: string): void {
    this.commonService.setCommonSearchText(value);
  }

  useSandTheme(): void {
    this.themeService.setTheme('sand');
  }

  minutes(totalSeconds: number): number {
    return Math.round(totalSeconds / 60);
  }

  private matches(
    item: { title: string; courseTitle?: string | null; courseCategory?: string | null },
    hostId: string | null | undefined
  ): boolean {
    return matchesFilter(item, this.hostName(hostId), this.search(), this.category());
  }

  /** A failure only hides the replays; the class list has its own error state. */
  private loadReplays(): void {
    this.facade
      .loadReplays()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (replays) => this.replays.set(replays), error: () => this.replays.set([]) });
  }

  private loadResources(): void {
    const id = this.next()?.liveClass.id;
    if (!id) return;
    this.facade
      .loadResources(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (resources) => this.resources.set(resources), error: () => this.resources.set([]) });
  }

  private isUpcoming(liveClass: IManagedLiveClass): boolean {
    if (liveClass.status === 'live') return true;
    if (liveClass.status !== 'scheduled') return false;
    const end = new Date(liveClass.scheduledEnd || liveClass.scheduledStart).getTime();
    return Number.isNaN(end) || end >= Date.now();
  }

  private downloadIcs(classes: IManagedLiveClass[], fileName: string): void {
    const blob = new Blob([buildIcs(classes, new Date())], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  private patchAttendance(classId: string, patch: Partial<AttendancePanel>): void {
    this.attendance.update((panel) => (panel?.classId === classId ? { ...panel, ...patch } : panel));
  }
}
