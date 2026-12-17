import { createReducer, on } from '@ngrx/store';
import { QuestionnaireActions } from './questionnaire.actions';
import { initialQuestionnaireState } from './questionnaire.state';

export const questionnaireReducer = createReducer(
  initialQuestionnaireState,

  on(
    QuestionnaireActions.loadQuestions,
    QuestionnaireActions.loadSubmittedAnswers,
    QuestionnaireActions.loadStudentAnswersByCourse,
    QuestionnaireActions.loadAnswersByCourse,
    QuestionnaireActions.loadAnswerHistory,
    QuestionnaireActions.loadAnswerFeedback,
    QuestionnaireActions.loadAnswerFeedbackHistory,
    (state) => ({ ...state, loading: true, error: null })
  ),
  on(QuestionnaireActions.loadQuestionsSuccess, (state, { questions }) => ({
    ...state,
    questions,
    loading: false,
    error: null,
  })),
  on(
    QuestionnaireActions.loadSubmittedAnswersSuccess,
    QuestionnaireActions.loadStudentAnswersByCourseSuccess,
    QuestionnaireActions.loadAnswersByCourseSuccess,
    QuestionnaireActions.loadAnswerHistorySuccess,
    QuestionnaireActions.loadAnswerFeedbackSuccess,
    QuestionnaireActions.loadAnswerFeedbackHistorySuccess,
    (state) => ({ ...state, loading: false, error: null })
  ),
  on(
    QuestionnaireActions.loadQuestionsFailure,
    QuestionnaireActions.loadSubmittedAnswersFailure,
    QuestionnaireActions.loadStudentAnswersByCourseFailure,
    QuestionnaireActions.loadAnswersByCourseFailure,
    QuestionnaireActions.loadAnswerHistoryFailure,
    QuestionnaireActions.loadAnswerFeedbackFailure,
    QuestionnaireActions.loadAnswerFeedbackHistoryFailure,
    (state, { error }) => ({ ...state, loading: false, error })
  ),

  on(
    QuestionnaireActions.createQuestion,
    QuestionnaireActions.updateQuestion,
    QuestionnaireActions.deleteQuestion,
    QuestionnaireActions.submitAnswers,
    QuestionnaireActions.updateAnswers,
    QuestionnaireActions.publishAnswerFeedback,
    (state) => ({ ...state, saving: true, error: null })
  ),
  on(
    QuestionnaireActions.createQuestionSuccess,
    QuestionnaireActions.updateQuestionSuccess,
    QuestionnaireActions.deleteQuestionSuccess,
    QuestionnaireActions.submitAnswersSuccess,
    QuestionnaireActions.updateAnswersSuccess,
    QuestionnaireActions.publishAnswerFeedbackSuccess,
    (state) => ({ ...state, saving: false, error: null })
  ),
  on(
    QuestionnaireActions.createQuestionFailure,
    QuestionnaireActions.updateQuestionFailure,
    QuestionnaireActions.deleteQuestionFailure,
    QuestionnaireActions.submitAnswersFailure,
    QuestionnaireActions.updateAnswersFailure,
    QuestionnaireActions.publishAnswerFeedbackFailure,
    (state, { error }) => ({ ...state, saving: false, error })
  )
);
