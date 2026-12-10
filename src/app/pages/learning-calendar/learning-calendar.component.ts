import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { ILiveClass } from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * The learner's calendar of upcoming and live classes (P0 §3 / §5). Data comes
 * through the live-class facade; joining authorizes server-side and opens the
 * provider classroom in a new tab.
 */
@Component({
  selector: 'app-learning-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './learning-calendar.component.html',
  styleUrl: './learning-calendar.component.scss',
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
