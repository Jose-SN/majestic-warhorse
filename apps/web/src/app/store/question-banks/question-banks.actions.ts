import { createActionGroup, props } from '@ngrx/store';
import {
  IQuestionBank,
  IQuestionBankItem,
} from '@web-app/services/api-service/question-banks-api.service';

export const QuestionBanksActions = createActionGroup({
  source: 'Question Banks',
  events: {
    'Load': props<{ organizationId?: string; courseId?: string }>(),
    'Load Success': props<{ banks: IQuestionBank[] }>(),
    'Load Failure': props<{ error: string }>(),

    'Detail': props<{ id: string }>(),
    'Detail Success': props<{ bank: IQuestionBank }>(),
    'Detail Failure': props<{ error: string }>(),

    'Create': props<{ input: Partial<IQuestionBank> }>(),
    'Create Success': props<{ bank: IQuestionBank }>(),
    'Create Failure': props<{ error: string }>(),

    'Remove': props<{ id: string }>(),
    'Remove Success': props<{ id: string }>(),
    'Remove Failure': props<{ error: string }>(),

    'Add Item': props<{ bankId: string; item: Partial<IQuestionBankItem> }>(),
    'Add Item Success': props<{ item: IQuestionBankItem }>(),
    'Add Item Failure': props<{ error: string }>(),
  },
});
