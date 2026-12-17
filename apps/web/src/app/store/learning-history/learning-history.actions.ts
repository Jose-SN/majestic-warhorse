import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  ILearningHistory,
  IOrgOverview,
  ITeacherRoster,
} from '@web-app/services/api-service/learning-history-api.service';

export const LearningHistoryActions = createActionGroup({
  source: 'Learning History',
  events: {
    'Load': props<{ userId: string }>(),
    'Load Success': props<{ userId: string; history: ILearningHistory }>(),
    'Load Failure': props<{ userId: string; error: string }>(),
    'Load Roster': props<{ teacherId: string }>(),
    'Load Roster Success': props<{ roster: ITeacherRoster }>(),
    'Load Roster Failure': props<{ teacherId: string; error: string }>(),
    'Load Org Overview': emptyProps(),
    'Load Org Overview Success': props<{ overview: IOrgOverview }>(),
    'Load Org Overview Failure': props<{ error: string }>(),
  },
});
