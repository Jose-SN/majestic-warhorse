import { createActionGroup, props } from '@ngrx/store';
import {
  ILiveClass,
  ILiveClassInput,
  LiveClassStatus,
} from 'src/app/services/api-service/live-classes-api.service';

export const LiveClassesActions = createActionGroup({
  source: 'Live Classes',
  events: {
    'Load Upcoming': props<{ userId: string }>(),
    'Load Upcoming Success': props<{ classes: ILiveClass[] }>(),
    'Load Upcoming Failure': props<{ error: string }>(),

    'Load By Course': props<{ courseId: string }>(),
    'Load By Course Success': props<{ classes: ILiveClass[] }>(),
    'Load By Course Failure': props<{ error: string }>(),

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
  },
});
