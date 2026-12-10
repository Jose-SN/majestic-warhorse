import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ILiveClass, ILiveClassReplay } from 'src/app/services/api-service/live-classes-api.service';
import { weekDays } from '../live-classes.view-model';

interface DayEntry {
  id: string;
  title: string;
  start: string;
  note: string;
}

const sameDay = (value: string | number | Date, day: Date): boolean =>
  new Date(value).toDateString() === day.toDateString();

/** Monday-to-Sunday strip over the classes and replays the page already holds. */
@Component({
  selector: 'app-week-calendar',
  imports: [DatePipe],
  templateUrl: './week-calendar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class WeekCalendarComponent {
  readonly classes = input<ILiveClass[]>([]);
  readonly replays = input<ILiveClassReplay[]>([]);
  readonly now = input.required<number>();

  private readonly weekOffset = signal(0);
  private readonly picked = signal<Date | null>(null);

  readonly days = computed(() => {
    const anchor = new Date(this.now());
    anchor.setDate(anchor.getDate() + this.weekOffset() * 7);
    return weekDays(anchor);
  });

  /** The picked day, else today, else the Monday of the week shown. */
  readonly selected = computed(() => {
    const days = this.days();
    const wanted = this.picked() ?? new Date(this.now());
    return days.find((day) => sameDay(wanted, day)) ?? days[0];
  });

  readonly entries = computed<DayEntry[]>(() => {
    const day = this.selected();
    const classes = this.classes().filter((c) => c.status !== 'canceled');
    const listed = new Set(classes.map((c) => c.id));
    return [
      ...classes.map((c) => ({ id: c.id, title: c.title, start: c.scheduledStart, note: c.status === 'live' ? 'Live now' : '' })),
      ...this.replays()
        .filter((r) => !listed.has(r.liveClassId))
        .map((r) => ({ id: r.id, title: r.title, start: r.scheduledStart, note: 'Replay' })),
    ]
      .filter((entry) => sameDay(entry.start, day))
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  });

  isSelected(day: Date): boolean {
    return sameDay(this.selected(), day);
  }

  select(day: Date): void {
    this.picked.set(day);
  }

  move(weeks: number): void {
    this.picked.set(null);
    this.weekOffset.update((offset) => offset + weeks);
  }
}
