import { createActionGroup, props } from '@ngrx/store';
import { ILearningHistory } from 'src/app/services/api-service/learning-history-api.service';

export const LearningHistoryActions = createActionGroup({
  source: 'Learning History',
  events: {
    'Load': props<{ userId: string }>(),
    'Load Success': props<{ history: ILearningHistory }>(),
    'Load Failure': props<{ error: string }>(),
  },
});
