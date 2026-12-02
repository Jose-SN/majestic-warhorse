import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { IQuestion, IQuestionCreate } from 'src/app/pages/questionnaire/model/question.model';
import {
  AnswerFeedbackApiResponse,
  AnswerFeedbackHistoryItem,
  AnswerFeedbackPayload,
  AnswerFeedbackResponseData,
} from 'src/app/pages/questionnaire/model/answer-feedback.model';
import {
  AnswerHistoryItem,
  AnswerSavePayload,
  AnswerUpdatePayload,
} from 'src/app/pages/questionnaire/model/answer.model';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const QuestionnaireActions = createActionGroup({
  source: 'Questionnaire',
  events: {
    'Load Questions': props<{ courseId?: string }>(),
    'Load Questions Success': props<{ questions: IQuestion[] }>(),
    'Load Questions Failure': props<{ error: string }>(),

    'Create Question': props<{ data: IQuestionCreate }>(),
    'Create Question Success': props<{ question: IQuestion }>(),
    'Create Question Failure': props<{ error: string }>(),

    'Update Question': props<{ questionId: string; data: Partial<IQuestionCreate> }>(),
    'Update Question Success': props<{ question: IQuestion }>(),
    'Update Question Failure': props<{ error: string }>(),

    'Delete Question': props<{ questionId: string }>(),
    'Delete Question Success': props<{ response: any }>(),
    'Delete Question Failure': props<{ error: string }>(),

    'Submit Answers': props<{ payload: AnswerSavePayload[] }>(),
    'Submit Answers Success': props<{ response: any }>(),
    'Submit Answers Failure': props<{ error: string }>(),

    'Update Answers': props<{ payload: AnswerUpdatePayload[] }>(),
    'Update Answers Success': props<{ response: any }>(),
    'Update Answers Failure': props<{ error: string }>(),

    'Load Submitted Answers': emptyProps(),
    'Load Submitted Answers Success': props<{ answers: any[] }>(),
    'Load Submitted Answers Failure': props<{ error: string }>(),

    'Load Student Answers By Course': props<{ courseId: string; submittedBy: string }>(),
    'Load Student Answers By Course Success': props<{ answers: any[] }>(),
    'Load Student Answers By Course Failure': props<{ error: string }>(),

    'Load Answers By Course': props<{ courseId: string; submittedBy?: string }>(),
    'Load Answers By Course Success': props<{ answers: any[] }>(),
    'Load Answers By Course Failure': props<{ error: string }>(),

    'Load Answer History': props<{ courseId: string; submittedBy: string }>(),
    'Load Answer History Success': props<{ history: AnswerHistoryItem[] }>(),
    'Load Answer History Failure': props<{ error: string }>(),

    'Publish Answer Feedback': props<{ studentUserId: string; payload: AnswerFeedbackPayload }>(),
    'Publish Answer Feedback Success': props<{ response: AnswerFeedbackApiResponse }>(),
    'Publish Answer Feedback Failure': props<{ error: string }>(),

    'Load Answer Feedback': props<{ studentUserId: string; courseId: string }>(),
    'Load Answer Feedback Success': props<{ feedback: AnswerFeedbackResponseData | null }>(),
    'Load Answer Feedback Failure': props<{ error: string }>(),

    'Load Answer Feedback History': props<{ studentUserId: string; courseId: string }>(),
    'Load Answer Feedback History Success': props<{ history: AnswerFeedbackHistoryItem[] }>(),
    'Load Answer Feedback History Failure': props<{ error: string }>(),
  },
});
