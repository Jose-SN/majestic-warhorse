import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  ILiveClass,
  ILiveClassAttendance,
  ILiveClassInput,
  IManagedLiveClass,
  ILiveClassPoll,
  ILiveClassRecording,
  ILiveClassReplay,
  ILiveClassResource,
  LiveClassStatus,
  ModerationAction,
  PollStatus,
  ResourceKind,
} from '@web-app/services/api-service/live-classes-api.service';
import { LiveClassesActions } from './live-classes.actions';
import { selectLiveClassesBusy, selectUpcomingLiveClasses } from './live-classes.selectors';

/** Entry point for the live-class slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class LiveClassesFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly busy$ = this.store.select(selectLiveClassesBusy);
  /** Last loaded upcoming classes; null until `loadUpcoming` has succeeded once. */
  readonly upcoming$ = this.store.select(selectUpcomingLiveClasses);

  /** Upcoming/live classes for the current user (the calendar). */
  loadUpcoming(userId: string): Observable<ILiveClass[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadUpcoming({ userId }),
      LiveClassesActions.loadUpcomingSuccess.type,
      LiveClassesActions.loadUpcomingFailure.type,
      (action) => action['classes'] as ILiveClass[]
    );
  }

  /** All classes for a course (instructor view). */
  loadByCourse(courseId: string): Observable<ILiveClass[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadByCourse({ courseId }),
      LiveClassesActions.loadByCourseSuccess.type,
      LiveClassesActions.loadByCourseFailure.type,
      (action) => action['classes'] as ILiveClass[]
    );
  }

  /** Every class the caller manages (org admin: the org; instructor: own classes/courses). */
  loadManaged(): Observable<IManagedLiveClass[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadManaged(),
      LiveClassesActions.loadManagedSuccess.type,
      LiveClassesActions.loadManagedFailure.type,
      (action) => action['classes'] as IManagedLiveClass[]
    );
  }

  /** Recordings the current user may watch. */
  loadReplays(): Observable<ILiveClassReplay[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadReplays(),
      LiveClassesActions.loadReplaysSuccess.type,
      LiveClassesActions.loadReplaysFailure.type,
      (action) => action['replays'] as ILiveClassReplay[]
    );
  }

  /** Per-learner attendance for a class (managers only). */
  loadAttendance(id: string): Observable<ILiveClassAttendance[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadAttendance({ id }),
      LiveClassesActions.loadAttendanceSuccess.type,
      LiveClassesActions.loadAttendanceFailure.type,
      (action) => action['attendance'] as ILiveClassAttendance[]
    );
  }

  /** Schedule a class. */
  schedule(input: ILiveClassInput): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.schedule({ input }),
      LiveClassesActions.scheduleSuccess.type,
      LiveClassesActions.scheduleFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Set lifecycle status (e.g. cancel). */
  setStatus(id: string, status: LiveClassStatus): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.setStatus({ id, status }),
      LiveClassesActions.setStatusSuccess.type,
      LiveClassesActions.setStatusFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Authorize + record a join; resolves with the class and its join URL. */
  join(id: string): Observable<ILiveClass> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.join({ id }),
      LiveClassesActions.joinSuccess.type,
      LiveClassesActions.joinFailure.type,
      (action) => action['liveClass'] as ILiveClass
    );
  }

  /** Record a leave. */
  leave(id: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.leave({ id }),
      LiveClassesActions.leaveSuccess.type,
      LiveClassesActions.leaveFailure.type,
      (action) => action['id'] as string
    );
  }

  // -- resources -----------------------------------------------------------

  loadResources(id: string): Observable<ILiveClassResource[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadResources({ id }),
      LiveClassesActions.loadResourcesSuccess.type,
      LiveClassesActions.loadResourcesFailure.type,
      (a) => a['resources'] as ILiveClassResource[]
    );
  }

  addResource(id: string, title: string, url: string, kind?: ResourceKind): Observable<ILiveClassResource> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.addResource({ id, title, url, kind }),
      LiveClassesActions.addResourceSuccess.type,
      LiveClassesActions.addResourceFailure.type,
      (a) => a['resource'] as ILiveClassResource
    );
  }

  deleteResource(resourceId: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.deleteResource({ resourceId }),
      LiveClassesActions.deleteResourceSuccess.type,
      LiveClassesActions.deleteResourceFailure.type,
      (a) => a['resourceId'] as string
    );
  }

  // -- polls ---------------------------------------------------------------

  loadPolls(id: string): Observable<ILiveClassPoll[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadPolls({ id }),
      LiveClassesActions.loadPollsSuccess.type,
      LiveClassesActions.loadPollsFailure.type,
      (a) => a['polls'] as ILiveClassPoll[]
    );
  }

  createPoll(id: string, question: string, options: string[], allowMultiple?: boolean): Observable<ILiveClassPoll> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.createPoll({ id, question, options, allowMultiple }),
      LiveClassesActions.createPollSuccess.type,
      LiveClassesActions.createPollFailure.type,
      (a) => a['poll'] as ILiveClassPoll
    );
  }

  setPollStatus(pollId: string, status: PollStatus): Observable<ILiveClassPoll> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.setPollStatus({ pollId, status }),
      LiveClassesActions.setPollStatusSuccess.type,
      LiveClassesActions.setPollStatusFailure.type,
      (a) => a['poll'] as ILiveClassPoll
    );
  }

  votePoll(pollId: string, optionIds: string[]): Observable<ILiveClassPoll> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.votePoll({ pollId, optionIds }),
      LiveClassesActions.votePollSuccess.type,
      LiveClassesActions.votePollFailure.type,
      (a) => a['poll'] as ILiveClassPoll
    );
  }

  // -- recordings ----------------------------------------------------------

  loadRecordings(id: string): Observable<ILiveClassRecording[]> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.loadRecordings({ id }),
      LiveClassesActions.loadRecordingsSuccess.type,
      LiveClassesActions.loadRecordingsFailure.type,
      (a) => a['recordings'] as ILiveClassRecording[]
    );
  }

  startRecording(id: string, consentObtained: boolean, retentionDays?: number | null): Observable<ILiveClassRecording> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.startRecording({ id, consentObtained, retentionDays }),
      LiveClassesActions.startRecordingSuccess.type,
      LiveClassesActions.startRecordingFailure.type,
      (a) => a['recording'] as ILiveClassRecording
    );
  }

  attachRecording(recordingId: string, url: string): Observable<ILiveClassRecording> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.attachRecording({ recordingId, url }),
      LiveClassesActions.attachRecordingSuccess.type,
      LiveClassesActions.attachRecordingFailure.type,
      (a) => a['recording'] as ILiveClassRecording
    );
  }

  deleteRecording(recordingId: string): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.deleteRecording({ recordingId }),
      LiveClassesActions.deleteRecordingSuccess.type,
      LiveClassesActions.deleteRecordingFailure.type,
      (a) => a['recordingId'] as string
    );
  }

  // -- moderation ----------------------------------------------------------

  moderate(id: string, participantIdentity: string, action: ModerationAction): Observable<string> {
    return runAction(
      this.store,
      this.actions$,
      LiveClassesActions.moderate({ id, participantIdentity, action }),
      LiveClassesActions.moderateSuccess.type,
      LiveClassesActions.moderateFailure.type,
      (a) => a['id'] as string
    );
  }
}
