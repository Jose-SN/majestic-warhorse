import { createActionGroup, emptyProps, props } from '@ngrx/store';
import {
  IAssessment,
  IAssessmentAttempt,
  IAssessmentQuestion,
  IAttemptAnswerInput,
  IAttemptResult,
  IAttemptSession,
  IAssessmentReport,
  IAssessmentSubmissions,
  IAttemptFeedback,
  IMyAssessment,
  IMyAttempt,
  IStaffAttemptDetail,
} from '@web-app/services/api-service/assessments-api.service';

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

    'Load Submissions': props<{ assessmentId: string }>(),
    'Load Submissions Success': props<{ submissions: IAssessmentSubmissions }>(),
    'Load Submissions Failure': props<{ error: string }>(),

    'Load Attempt Detail': props<{ attemptId: string }>(),
    'Load Attempt Detail Success': props<{ detail: IStaffAttemptDetail }>(),
    'Load Attempt Detail Failure': props<{ error: string }>(),

    'Save Feedback': props<{ attemptId: string; note: string }>(),
    'Save Feedback Success': props<{ feedback: IAttemptFeedback }>(),
    'Save Feedback Failure': props<{ error: string }>(),

    'Load Mine': emptyProps(),
    'Load Mine Success': props<{ assessments: IMyAssessment[] }>(),
    'Load Mine Failure': props<{ error: string }>(),

    'Load My Attempts For': props<{ assessmentId: string }>(),
    'Load My Attempts For Success': props<{ attempts: IMyAttempt[] }>(),
    'Load My Attempts For Failure': props<{ error: string }>(),
  },
});
