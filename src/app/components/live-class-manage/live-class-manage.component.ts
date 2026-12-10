import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import {
  ILiveClassPoll,
  ILiveClassRecording,
  ILiveClassResource,
} from 'src/app/services/api-service/live-classes-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';

/**
 * Host-side management for one live class: post-class resources, in-class polls
 * (create / open / close with live results), and recordings (consent, retention,
 * attach URL, delete). All operations are authorized server-side; this is the
 * instructor surface. Participant voting and moderation live in the classroom.
 */
@Component({
  selector: 'app-live-class-manage',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './live-class-manage.component.html',
  styleUrl: './live-class-manage.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveClassManageComponent implements OnInit {
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  readonly classId = input.required<string>();

  readonly resources = signal<ILiveClassResource[]>([]);
  readonly polls = signal<ILiveClassPoll[]>([]);
  readonly recordings = signal<ILiveClassRecording[]>([]);
  readonly loading = signal(true);

  // Draft inputs.
  resourceTitle = '';
  resourceUrl = '';
  pollQuestion = '';
  pollOptionsText = '';
  pollAllowMultiple = false;
  recordingConsent = false;
  recordingRetentionDays: number | null = 30;

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    const id = this.classId();
    this.loading.set(true);
    this.facade
      .loadResources(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (r) => this.resources.set(r), error: () => this.resources.set([]) });
    this.facade
      .loadPolls(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (p) => this.polls.set(p), error: () => this.polls.set([]) });
    this.facade
      .loadRecordings(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rec) => {
          this.recordings.set(rec);
          this.loading.set(false);
        },
        error: () => {
          this.recordings.set([]);
          this.loading.set(false);
        },
      });
  }

  // -- resources ----------------------------------------------------------

  addResource(): void {
    const title = this.resourceTitle.trim();
    const url = this.resourceUrl.trim();
    if (!title || !url) return;
    this.facade
      .addResource(this.classId(), title, url)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (resource) => {
          this.resources.update((list) => [...list, resource]);
          this.resourceTitle = '';
          this.resourceUrl = '';
        },
        error: (err) => this.error(err, 'Could not add the resource'),
      });
  }

  deleteResource(resource: ILiveClassResource): void {
    this.facade
      .deleteResource(resource.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.resources.update((list) => list.filter((r) => r.id !== resource.id)),
        error: (err) => this.error(err, 'Could not remove the resource'),
      });
  }

  // -- polls --------------------------------------------------------------

  createPoll(): void {
    const question = this.pollQuestion.trim();
    const options = this.pollOptionsText
      .split('\n')
      .map((o) => o.trim())
      .filter(Boolean);
    if (!question || options.length < 2) {
      this.commonService.openToaster({
        message: 'A poll needs a question and at least two options (one per line)',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
      return;
    }
    this.facade
      .createPoll(this.classId(), question, options, this.pollAllowMultiple)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (poll) => {
          this.polls.update((list) => [...list, poll]);
          this.pollQuestion = '';
          this.pollOptionsText = '';
          this.pollAllowMultiple = false;
        },
        error: (err) => this.error(err, 'Could not create the poll'),
      });
  }

  togglePoll(poll: ILiveClassPoll): void {
    const next = poll.status === 'open' ? 'closed' : 'open';
    this.facade
      .setPollStatus(poll.id, next)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.polls.update((list) => list.map((p) => (p.id === updated.id ? updated : p))),
        error: (err) => this.error(err, 'Could not update the poll'),
      });
  }

  optionPercent(poll: ILiveClassPoll, votes = 0): number {
    const total = poll.totalVotes ?? 0;
    return total > 0 ? Math.round((votes / total) * 100) : 0;
  }

  // -- recordings ---------------------------------------------------------

  startRecording(): void {
    if (!this.recordingConsent) {
      this.commonService.openToaster({
        message: 'Confirm participant consent before recording',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
      return;
    }
    this.facade
      .startRecording(this.classId(), true, this.recordingRetentionDays)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rec) => {
          this.recordings.update((list) => [rec, ...list]);
          this.recordingConsent = false;
        },
        error: (err) => this.error(err, 'Could not start the recording'),
      });
  }

  attachRecording(rec: ILiveClassRecording): void {
    const url = (window.prompt('Recording URL') || '').trim();
    if (!url) return;
    this.facade
      .attachRecording(rec.id, url)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.recordings.update((list) => list.map((r) => (r.id === updated.id ? updated : r))),
        error: (err) => this.error(err, 'Could not attach the recording'),
      });
  }

  deleteRecording(rec: ILiveClassRecording): void {
    this.facade
      .deleteRecording(rec.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.recordings.update((list) => list.filter((r) => r.id !== rec.id)),
        error: (err) => this.error(err, 'Could not delete the recording'),
      });
  }

  whenLabel(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
  }

  private error(err: unknown, fallback: string): void {
    this.commonService.openToaster({
      message: (err as { message?: string })?.message || fallback,
      messageType: TOASTER_MESSAGE_TYPE.ERROR,
    });
  }
}
