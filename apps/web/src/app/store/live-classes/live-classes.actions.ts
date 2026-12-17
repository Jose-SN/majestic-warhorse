import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  ILiveClass,
  ILiveClassAttendance,
  IManagedLiveClass,
  ILiveClassInput,
  ILiveClassPoll,
  ILiveClassRecording,
  ILiveClassReplay,
  ILiveClassResource,
  LiveClassStatus,
  ModerationAction,
  PollStatus,
  ResourceKind,
} from '@web-app/services/api-service/live-classes-api.service';

export const LiveClassesActions = createActionGroup({
  source: 'Live Classes',
  events: {
    'Load Upcoming': props<{ userId: string }>(),
    'Load Upcoming Success': props<{ classes: ILiveClass[] }>(),
    'Load Upcoming Failure': props<{ error: string }>(),

    'Load By Course': props<{ courseId: string }>(),
    'Load By Course Success': props<{ classes: ILiveClass[] }>(),
    'Load By Course Failure': props<{ error: string }>(),

    'Load Managed': emptyProps(),
    'Load Managed Success': props<{ classes: IManagedLiveClass[] }>(),
    'Load Managed Failure': props<{ error: string }>(),

    'Load Replays': emptyProps(),
    'Load Replays Success': props<{ replays: ILiveClassReplay[] }>(),
    'Load Replays Failure': props<{ error: string }>(),

    'Load Attendance': props<{ id: string }>(),
    'Load Attendance Success': props<{ attendance: ILiveClassAttendance[] }>(),
    'Load Attendance Failure': props<{ error: string }>(),

    'Schedule': props<{ input: ILiveClassInput }>(),
    'Schedule Success': props<{ liveClass: ILiveClass }>(),
    'Schedule Failure': props<{ error: string }>(),

    'Set Status': props<{ id: string; status: LiveClassStatus }>(),
    'Set Status Success': props<{ liveClass: ILiveClass }>(),
    'Set Status Failure': props<{ error: string }>(),

    'Join': props<{ id: string }>(),
    'Join Success': props<{ liveClass: ILiveClass }>(),
    'Join Failure': props<{ error: string }>(),

    'Leave': props<{ id: string }>(),
    'Leave Success': props<{ id: string }>(),
    'Leave Failure': props<{ error: string }>(),

    // -- resources --
    'Load Resources': props<{ id: string }>(),
    'Load Resources Success': props<{ resources: ILiveClassResource[] }>(),
    'Load Resources Failure': props<{ error: string }>(),
    'Add Resource': props<{ id: string; title: string; url: string; kind?: ResourceKind }>(),
    'Add Resource Success': props<{ resource: ILiveClassResource }>(),
    'Add Resource Failure': props<{ error: string }>(),
    'Delete Resource': props<{ resourceId: string }>(),
    'Delete Resource Success': props<{ resourceId: string }>(),
    'Delete Resource Failure': props<{ error: string }>(),

    // -- polls --
    'Load Polls': props<{ id: string }>(),
    'Load Polls Success': props<{ polls: ILiveClassPoll[] }>(),
    'Load Polls Failure': props<{ error: string }>(),
    'Create Poll': props<{ id: string; question: string; options: string[]; allowMultiple?: boolean }>(),
    'Create Poll Success': props<{ poll: ILiveClassPoll }>(),
    'Create Poll Failure': props<{ error: string }>(),
    'Set Poll Status': props<{ pollId: string; status: PollStatus }>(),
    'Set Poll Status Success': props<{ poll: ILiveClassPoll }>(),
    'Set Poll Status Failure': props<{ error: string }>(),
    'Vote Poll': props<{ pollId: string; optionIds: string[] }>(),
    'Vote Poll Success': props<{ poll: ILiveClassPoll }>(),
    'Vote Poll Failure': props<{ error: string }>(),

    // -- recordings --
    'Load Recordings': props<{ id: string }>(),
    'Load Recordings Success': props<{ recordings: ILiveClassRecording[] }>(),
    'Load Recordings Failure': props<{ error: string }>(),
    'Start Recording': props<{ id: string; consentObtained: boolean; retentionDays?: number | null }>(),
    'Start Recording Success': props<{ recording: ILiveClassRecording }>(),
    'Start Recording Failure': props<{ error: string }>(),
    'Attach Recording': props<{ recordingId: string; url: string }>(),
    'Attach Recording Success': props<{ recording: ILiveClassRecording }>(),
    'Attach Recording Failure': props<{ error: string }>(),
    'Delete Recording': props<{ recordingId: string }>(),
    'Delete Recording Success': props<{ recordingId: string }>(),
    'Delete Recording Failure': props<{ error: string }>(),

    // -- moderation --
    'Moderate': props<{ id: string; participantIdentity: string; action: ModerationAction }>(),
    'Moderate Success': props<{ id: string }>(),
    'Moderate Failure': props<{ error: string }>(),
  },
});
