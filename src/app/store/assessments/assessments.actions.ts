import { createActionGroup, props } from '@ngrx/store';
import {
  IAssessment,
  IAssessmentAttempt,
  IAssessmentQuestion,
  IAttemptAnswerInput,
  IAttemptResult,
  IAttemptSession,
  IAssessmentReport,
} from 'src/app/services/api-service/assessments-api.service';

export const AssessmentsActions = createActionGroup({
  source: 'Assessments',
  events: {
    'Load By Course': props<{ courseId: string; scope: 'author' | 'student' }>(),
    'Load By Course Success': props<{ assessments: IAssessment[] }>(),
    'Load By Course Failure': props<{ error: string }>(),

    'Load My Attempts': props<{ userId: string; courseId: string }>(),
    'Load My Attempts Success': props<{ attempts: IAssessmentAttempt[] }>(),
    'Load My Attempts Failure': props<{ error: string }>(),

    Detail: props<{ id: string }>(),
    'Detail Success': props<{ assessment: IAssessment }>(),
    'Detail Failure': props<{ error: string }>(),

    Create: props<{ payload: Partial<IAssessment> }>(),
    'Create Success': props<{ assessment: IAssessment }>(),
    'Create Failure': props<{ error: string }>(),

    Update: props<{ id: string; payload: Partial<IAssessment> }>(),
    'Update Success': props<{ assessment: IAssessment }>(),
    'Update Failure': props<{ error: string }>(),

    Remove: props<{ id: string }>(),
    'Remove Success': props<{ id: string }>(),
    'Remove Failure': props<{ error: string }>(),

    'Add Question': props<{ assessmentId: string; question: Partial<IAssessmentQuestion> }>(),
    'Add Question Success': props<{ question: IAssessmentQuestion }>(),
    'Add Question Failure': props<{ error: string }>(),

    'Update Question': props<{ questionId: string; question: Partial<IAssessmentQuestion> }>(),
    'Update Question Success': props<{ question: IAssessmentQuestion }>(),
    'Update Question Failure': props<{ error: string }>(),

    'Delete Question': props<{ questionId: string }>(),
    'Delete Question Success': props<{ id: string }>(),
    'Delete Question Failure': props<{ error: string }>(),

    'Start Attempt': props<{ assessmentId: string; userId: string; courseId?: string }>(),
    'Start Attempt Success': props<{ session: IAttemptSession }>(),
    'Start Attempt Failure': props<{ error: string }>(),

    'Submit Attempt': props<{ attemptId: string; userId: string; answers: IAttemptAnswerInput[] }>(),
    'Submit Attempt Success': props<{ result: IAttemptResult }>(),
    'Submit Attempt Failure': props<{ error: string }>(),

    'Review Attempt': props<{ attemptId: string; userId: string }>(),
    'Review Attempt Success': props<{ result: IAttemptResult }>(),
    'Review Attempt Failure': props<{ error: string }>(),

    Report: props<{ id: string }>(),
    'Report Success': props<{ report: IAssessmentReport }>(),
    'Report Failure': props<{ error: string }>(),
  },
});
