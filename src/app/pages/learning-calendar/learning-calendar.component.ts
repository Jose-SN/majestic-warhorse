import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { addDays, dayKey, isSameDay, monthWeeks, startOfDay, weekDays } from './calendar-grid';

export type CalendarView = 'month' | 'week' | 'agenda';

export interface CalendarCell {
  date: Date;
  key: string;
  inPeriod: boolean;
  isToday: boolean;
  items: ILiveClass[];
}

/**
 * The learner's calendar of upcoming and live classes (P0 §3 / §5). Month, week
 * and agenda views over the same list. Data comes through the live-class
 * facade; joining authorizes server-side and opens the provider classroom.
 */
@Component({
  selector: 'app-learning-calendar',
  standalone: true,
  imports: [],
  templateUrl: './learning-calendar.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningCalendarComponent implements OnInit {
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly classes = signal<ILiveClass[]>([]);
  readonly loading = signal(true);
  readonly joiningId = signal<string | null>(null);

  readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly views: { id: CalendarView; label: string }[] = [
    { id: 'month', label: 'Month' },
    { id: 'week', label: 'Week' },
    { id: 'agenda', label: 'Agenda' },
  ];

  readonly view = signal<CalendarView>('month');
  readonly today = signal(startOfDay(new Date()));
  /** Any day inside the month or week being shown. */
  readonly cursor = signal(startOfDay(new Date()));
  readonly selected = signal(startOfDay(new Date()));
  readonly search = signal('');

  readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.classes();
    return this.classes().filter((item) =>
      [item.title, item.description, item.courseTitle].some((text) => text?.toLowerCase().includes(term))
    );
  });

  private readonly byDay = computed(() => {
    const map = new Map<string, ILiveClass[]>();
    const sorted = [...this.filtered()].sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart));
    for (const item of sorted) {
      const start = new Date(item.scheduledStart);
      if (Number.isNaN(start.getTime())) continue;
      const key = dayKey(start);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  });

  readonly title = computed(() => {
    const cursor = this.cursor();
    if (this.view() === 'week') {
      const days = weekDays(cursor);
      const first = days[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const last = days[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      return `${first} to ${last}`;
    }
    return cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  });

  /** Rows of day cells for the month or week view. */
  readonly rows = computed<CalendarCell[][]>(() => {
    const cursor = this.cursor();
    const today = this.today();
    const weeks =
      this.view() === 'week' ? [weekDays(cursor)] : monthWeeks(cursor.getFullYear(), cursor.getMonth());
    return weeks.map((week) =>
      week.map((date) => ({
        date,
        key: dayKey(date),
        inPeriod: this.view() === 'week' || date.getMonth() === cursor.getMonth(),
        isToday: isSameDay(date, today),
        items: this.byDay().get(dayKey(date)) ?? [],
      }))
    );
  });

  readonly selectedItems = computed(() => this.byDay().get(dayKey(this.selected())) ?? []);

  readonly selectedLabel = computed(() => {
    const date = this.selected();
    const label = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    return isSameDay(date, this.today()) ? `${label} (today)` : label;
  });

  /** Days with classes in the visible month or week, for the agenda view. */
  readonly agendaGroups = computed(() => {
    const cursor = this.cursor();
    const groups: { date: Date; key: string; items: ILiveClass[] }[] = [];
    for (const [key, items] of this.byDay()) {
      const [y, m, d] = key.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      if (date.getFullYear() === cursor.getFullYear() && date.getMonth() === cursor.getMonth()) {
        groups.push({ date, key, items });
      }
    }
    return groups.sort((a, b) => a.date.getTime() - b.date.getTime());
  });

  /** The class to join next: one that is live now, otherwise the earliest still open. */
  readonly upNext = computed(() => {
    const open = this.classes()
      .filter((item) => this.canJoin(item))
      .sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart));
    return open.find((item) => item.status === 'live') ?? open[0] ?? null;
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.facade
      .loadUpcoming(userId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (classes) => {
          this.classes.set(classes);
          this.loading.set(false);
        },
        error: () => {
          this.classes.set([]);
          this.loading.set(false);
        },
      });
  }

  setView(view: CalendarView): void {
    this.view.set(view);
  }

  /** Step the month (month and agenda views) or the week. */
  step(direction: -1 | 1): void {
    const cursor = this.cursor();
    this.cursor.set(
      this.view() === 'week'
        ? addDays(cursor, direction * 7)
        : new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1)
    );
  }

  goToday(): void {
    const today = startOfDay(new Date());
    this.today.set(today);
    this.cursor.set(today);
    this.selected.set(today);
  }

  selectDay(date: Date): void {
    this.selected.set(date);
  }

  onSearch(value: string): void {
    this.search.set(value);
  }

  /** "Live now", "Starting soon" (within the hour) or "Up next". */
  upNextLabel(liveClass: ILiveClass): string {
    if (liveClass.status === 'live') return 'Live now';
    const minutes = (new Date(liveClass.scheduledStart).getTime() - Date.now()) / 60000;
    return minutes <= 60 ? 'Starting soon' : 'Up next';
  }

  /** Pill colors by status; live classes stand out, finished ones fade. */
  pillClass(liveClass: ILiveClass): string {
    switch (liveClass.status) {
      case 'live':
        return 'bg-live-soft text-live-strong';
      case 'scheduled':
        return 'bg-ink text-on-ink';
      default:
        return 'bg-surface text-content-muted';
    }
  }

  join(liveClass: ILiveClass): void {
    if (this.joiningId()) return;
    this.joiningId.set(liveClass.id);
    this.facade
      .join(liveClass.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (joined) => {
          this.joiningId.set(null);
          const grant = joined.grant;
          if (grant?.mode === 'livekit') {
            // WebRTC class: open the in-app classroom, passing the connect grant.
            this.router.navigate(['/live-class', joined.id], { state: { grant } });
          } else if (grant?.joinUrl || joined.joinUrl) {
            // Link-based class (demo / Jitsi): open the room in a new tab.
            window.open(grant?.joinUrl || joined.joinUrl!, '_blank', 'noopener,noreferrer');
          } else {
            this.commonService.openToaster({
              message: 'This class has no join link yet.',
              messageType: TOASTER_MESSAGE_TYPE.ERROR,
            });
          }
        },
        error: (err) => {
          this.joiningId.set(null);
          this.commonService.openToaster({
            message: err?.message || 'Could not join this class',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  /** A class is joinable while it is scheduled or live (the backend is the gate). */
  canJoin(liveClass: ILiveClass): boolean {
    return liveClass.status === 'scheduled' || liveClass.status === 'live';
  }

  dayLabel(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  timeLabel(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
}
