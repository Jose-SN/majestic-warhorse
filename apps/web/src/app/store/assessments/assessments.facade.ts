import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  IAssessment,
  IAssessmentQuestion,
  IAssessmentReport,
  IAssessmentSubmissions,
  IAttemptAnswerInput,
  IAttemptFeedback,
  IMyAssessment,
  IMyAttempt,
  IStaffAttemptDetail,
  IAttemptResult,
  IAttemptSession,
} from '@web-app/services/api-service/assessments-api.service';
import { AssessmentsActions } from './assessments.actions';
import {
  selectAssessmentAttempts,
  selectAssessments,
  selectAssessmentsError,
  selectAssessmentsLoading,
  selectAssessmentsSaving,
} from './assessments.selectors';

/** Entry point for the assessments slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class AssessmentsFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly assessments$ = this.store.select(selectAssessments);
  readonly attempts$ = this.store.select(selectAssessmentAttempts);
  readonly loading$ = this.store.select(selectAssessmentsLoading);
  readonly saving$ = this.store.select(selectAssessmentsSaving);
  readonly error$ = this.store.select(selectAssessmentsError);

  loadByCourse(courseId: string, scope: 'author' | 'student'): void {
    this.store.dispatch(AssessmentsActions.loadByCourse({ courseId, scope }));
  }

  loadMyAttempts(userId: string, courseId: string): void {
    this.store.dispatch(AssessmentsActions.loadMyAttempts({ userId, courseId }));
  }

  detail(id: string): Observable<IAssessment> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.detail({ id }),
      AssessmentsActions.detailSuccess.type,
      AssessmentsActions.detailFailure.type,
      (a) => a['assessment'] as IAssessment
    );
  }

  create(payload: Partial<IAssessment>): Observable<IAssessment> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.create({ payload }),
      AssessmentsActions.createSuccess.type,
      AssessmentsActions.createFailure.type,
      (a) => a['assessment'] as IAssessment
    );
  }

  update(id: string, payload: Partial<IAssessment>): Observable<IAssessment> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.update({ id, payload }),
      AssessmentsActions.updateSuccess.type,
      AssessmentsActions.updateFailure.type,
      (a) => a['assessment'] as IAssessment
    );
  }

  remove(id: string): Observable<{ id: string }> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.remove({ id }),
      AssessmentsActions.removeSuccess.type,
      AssessmentsActions.removeFailure.type,
      (a) => ({ id: a['id'] as string })
    );
  }

  addQuestion(
    assessmentId: string,
    question: Partial<IAssessmentQuestion>
  ): Observable<IAssessmentQuestion> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.addQuestion({ assessmentId, question }),
      AssessmentsActions.addQuestionSuccess.type,
      AssessmentsActions.addQuestionFailure.type,
      (a) => a['question'] as IAssessmentQuestion
    );
  }

  updateQuestion(
    questionId: string,
    question: Partial<IAssessmentQuestion>
  ): Observable<IAssessmentQuestion> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.updateQuestion({ questionId, question }),
      AssessmentsActions.updateQuestionSuccess.type,
      AssessmentsActions.updateQuestionFailure.type,
      (a) => a['question'] as IAssessmentQuestion
    );
  }

  deleteQuestion(questionId: string): Observable<{ id: string }> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.deleteQuestion({ questionId }),
      AssessmentsActions.deleteQuestionSuccess.type,
      AssessmentsActions.deleteQuestionFailure.type,
      (a) => ({ id: a['id'] as string })
    );
  }

  startAttempt(assessmentId: string, userId: string, courseId?: string): Observable<IAttemptSession> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.startAttempt({ assessmentId, userId, courseId }),
      AssessmentsActions.startAttemptSuccess.type,
      AssessmentsActions.startAttemptFailure.type,
      (a) => a['session'] as IAttemptSession
    );
  }

  submitAttempt(
    attemptId: string,
    userId: string,
    answers: IAttemptAnswerInput[]
  ): Observable<IAttemptResult> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.submitAttempt({ attemptId, userId, answers }),
      AssessmentsActions.submitAttemptSuccess.type,
      AssessmentsActions.submitAttemptFailure.type,
      (a) => a['result'] as IAttemptResult
    );
  }

  reviewAttempt(attemptId: string, userId: string): Observable<IAttemptResult> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.reviewAttempt({ attemptId, userId }),
      AssessmentsActions.reviewAttemptSuccess.type,
      AssessmentsActions.reviewAttemptFailure.type,
      (a) => a['result'] as IAttemptResult
    );
  }

  submissions(assessmentId: string): Observable<IAssessmentSubmissions> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.loadSubmissions({ assessmentId }),
      AssessmentsActions.loadSubmissionsSuccess.type,
      AssessmentsActions.loadSubmissionsFailure.type,
      (a) => a['submissions'] as IAssessmentSubmissions
    );
  }

  attemptDetail(attemptId: string): Observable<IStaffAttemptDetail> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.loadAttemptDetail({ attemptId }),
      AssessmentsActions.loadAttemptDetailSuccess.type,
      AssessmentsActions.loadAttemptDetailFailure.type,
      (a) => a['detail'] as IStaffAttemptDetail
    );
  }

  saveFeedback(attemptId: string, note: string): Observable<IAttemptFeedback> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.saveFeedback({ attemptId, note }),
      AssessmentsActions.saveFeedbackSuccess.type,
      AssessmentsActions.saveFeedbackFailure.type,
      (a) => a['feedback'] as IAttemptFeedback
    );
  }

  mine(): Observable<IMyAssessment[]> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.loadMine(),
      AssessmentsActions.loadMineSuccess.type,
      AssessmentsActions.loadMineFailure.type,
      (a) => a['assessments'] as IMyAssessment[]
    );
  }

  myAttemptsFor(assessmentId: string): Observable<IMyAttempt[]> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.loadMyAttemptsFor({ assessmentId }),
      AssessmentsActions.loadMyAttemptsForSuccess.type,
      AssessmentsActions.loadMyAttemptsForFailure.type,
      (a) => a['attempts'] as IMyAttempt[]
    );
  }

  report(id: string): Observable<IAssessmentReport> {
    return runAction(
      this.store,
      this.actions$,
      AssessmentsActions.report({ id }),
      AssessmentsActions.reportSuccess.type,
      AssessmentsActions.reportFailure.type,
      (a) => a['report'] as IAssessmentReport
    );
  }
}
