import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LocalTrackPublication,
  Participant,
  RemoteTrack,
  Room,
  RoomEvent,
  Track,
} from 'livekit-client';
import { LiveClassesFacade } from '@shared-services/store/live-classes/live-classes.facade';
import {
  IJoinGrant,
  ILiveClassPoll,
  ModerationAction,
} from '@shared-services/api-service/live-classes-api.service';
import { CommonService } from '@web-app/shared/services/common.service';

type ClassroomStatus = 'connecting' | 'connected' | 'error' | 'ended';

/**
 * In-app LiveKit classroom (Phase 5b). Reached from the calendar for classes on
 * the `livekit` provider. The connect grant (server URL + per-participant token)
 * is passed in router state by the calendar, or fetched by re-joining on a deep
 * link / refresh. Attendance is already recorded server-side by the join call;
 * leaving the room closes the attendance interval.
 *
 * Scaffold scope: connect, publish camera + mic, subscribe to remote tracks,
 * toggle mic / camera / screen-share, and leave. Host moderation (mute others,
 * remove participant) and recording are the next slice; the host already holds
 * `roomAdmin` in the token, so those are additive.
 */
@Component({
  selector: 'app-live-classroom',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-classroom.component.html',
  styleUrl: './live-classroom.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveClassroomComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly facade = inject(LiveClassesFacade);
  private readonly commonService = inject(CommonService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly stage = viewChild.required<ElementRef<HTMLDivElement>>('stage');

  readonly status = signal<ClassroomStatus>('connecting');
  readonly errorMessage = signal<string>('');
  readonly micOn = signal(true);
  readonly camOn = signal(true);
  readonly sharing = signal(false);
  readonly isHost = signal(false);
  readonly participantCount = signal(1);
  /** Open polls the participant can answer. */
  readonly polls = signal<ILiveClassPoll[]>([]);
  /** Remote participants, for host moderation. */
  readonly participants = signal<{ identity: string; name: string }[]>([]);

  private classId = '';
  private room: Room | null = null;
  /** Video/audio tiles keyed by track sid, for attach/detach on track events. */
  private readonly tiles = new Map<string, HTMLElement>();

  ngOnInit(): void {
    this.classId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.classId) {
      this.fail('Missing class id');
      return;
    }

    const grant = (history.state?.grant ?? null) as IJoinGrant | null;
    if (grant?.mode === 'livekit') {
      this.connect(grant);
      return;
    }

    // Deep link or refresh: no grant in router state, so re-join to get one.
    this.facade
      .join(this.classId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (joined) => {
          if (joined.grant?.mode === 'livekit') {
            this.connect(joined.grant);
          } else if (joined.grant?.joinUrl || joined.joinUrl) {
            // Not a LiveKit class after all: send them to the link-based room.
            window.location.href = (joined.grant?.joinUrl || joined.joinUrl) as string;
          } else {
            this.fail('This class is not available to join');
          }
        },
        error: (err) => this.fail(err?.message || 'Could not join this class'),
      });
  }

  ngOnDestroy(): void {
    void this.teardown(false);
  }

  private async connect(grant: IJoinGrant): Promise<void> {
    if (!grant.serverUrl || !grant.token) {
      this.fail('Classroom connection details are missing');
      return;
    }
    this.isHost.set(grant.role === 'host');

    const room = new Room({ adaptiveStream: true, dynacast: true });
    this.room = room;

    room
      .on(RoomEvent.TrackSubscribed, (track, _pub, participant) =>
        this.attachTrack(track, this.displayName(participant))
      )
      .on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => this.detachTrack(track))
      .on(RoomEvent.LocalTrackPublished, (pub: LocalTrackPublication) => {
        if (pub.track) this.attachTrack(pub.track, 'You');
      })
      .on(RoomEvent.LocalTrackUnpublished, (pub: LocalTrackPublication) => {
        if (pub.track) this.detachTrack(pub.track);
      })
      .on(RoomEvent.ParticipantConnected, () => this.refreshParticipants())
      .on(RoomEvent.ParticipantDisconnected, () => this.refreshParticipants())
      .on(RoomEvent.Disconnected, () => {
        if (this.status() !== 'ended') this.status.set('ended');
      });

    try {
      await room.connect(grant.serverUrl, grant.token);
      await room.localParticipant.setCameraEnabled(true);
      await room.localParticipant.setMicrophoneEnabled(true);
      this.status.set('connected');
      this.refreshParticipants();
      this.loadPolls();
    } catch (err) {
      this.fail(err instanceof Error ? err.message : 'Could not connect to the classroom');
    }
  }

  async toggleMic(): Promise<void> {
    if (!this.room) return;
    const next = !this.micOn();
    await this.room.localParticipant.setMicrophoneEnabled(next);
    this.micOn.set(next);
  }

  async toggleCam(): Promise<void> {
    if (!this.room) return;
    const next = !this.camOn();
    await this.room.localParticipant.setCameraEnabled(next);
    this.camOn.set(next);
  }

  async toggleShare(): Promise<void> {
    if (!this.room) return;
    const next = !this.sharing();
    try {
      await this.room.localParticipant.setScreenShareEnabled(next);
      this.sharing.set(next);
    } catch {
      // User dismissed the picker, or screen share is unsupported here.
      this.sharing.set(false);
    }
  }

  async leave(): Promise<void> {
    await this.teardown(true);
    this.router.navigate(['/learning-calendar']);
  }

  private displayName(participant: Participant): string {
    return participant.name || participant.identity || 'Participant';
  }

  private attachTrack(track: Track | RemoteTrack, label: string): void {
    const element = track.attach();
    const wrap = document.createElement('div');
    if (track.kind === Track.Kind.Audio) {
      element.style.display = 'none';
      wrap.className = 'lc-audio';
      wrap.appendChild(element);
    } else {
      element.className = 'lc-video';
      (element as HTMLVideoElement).muted = label === 'You';
      const name = document.createElement('span');
      name.className = 'lc-tile-label';
      name.textContent = label;
      wrap.className = 'lc-tile';
      wrap.appendChild(element);
      wrap.appendChild(name);
    }
    this.tiles.set(track.sid ?? `${label}-${Date.now()}`, wrap);
    this.stage().nativeElement.appendChild(wrap);
  }

  private detachTrack(track: Track | RemoteTrack): void {
    track.detach().forEach((el) => el.remove());
    const key = track.sid ?? '';
    const wrap = this.tiles.get(key);
    wrap?.remove();
    this.tiles.delete(key);
  }

  private refreshParticipants(): void {
    if (!this.room) return;
    const remote = [...this.room.remoteParticipants.values()].map((p) => ({
      identity: p.identity,
      name: p.name || p.identity,
    }));
    this.participants.set(remote);
    this.participantCount.set(remote.length + 1);
  }

  // -- polls --------------------------------------------------------------

  private loadPolls(): void {
    this.facade
      .loadPolls(this.classId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (polls) => this.polls.set(polls.filter((p) => p.status === 'open')),
        error: () => this.polls.set([]),
      });
  }

  vote(poll: ILiveClassPoll, optionId: string): void {
    this.facade
      .votePoll(poll.id, [optionId])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.polls.update((list) => list.map((p) => (p.id === updated.id ? updated : p))),
        error: () => void 0,
      });
  }

  hasVoted(poll: ILiveClassPoll, optionId: string): boolean {
    return (poll.myVotes ?? []).includes(optionId);
  }

  // -- host moderation ----------------------------------------------------

  moderate(identity: string, action: ModerationAction): void {
    this.facade
      .moderate(this.classId, identity, action)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => void 0 });
  }

  private async teardown(recordLeave: boolean): Promise<void> {
    if (this.room) {
      try {
        await this.room.disconnect();
      } catch {
        // Already disconnected.
      }
      this.room = null;
    }
    this.tiles.clear();
    if (recordLeave && this.classId) {
      this.facade
        .leave(this.classId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ error: () => void 0 });
    }
  }

  private fail(message: string): void {
    this.errorMessage.set(message);
    this.status.set('error');
  }
}
