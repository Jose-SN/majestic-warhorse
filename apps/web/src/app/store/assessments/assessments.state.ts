import {
  IAssessment,
  IAssessmentAttempt,
} from '@web-app/services/api-service/assessments-api.service';

export const ASSESSMENTS_FEATURE_KEY = 'assessments';

export interface AssessmentsState {
  assessments: IAssessment[];
  attempts: IAssessmentAttempt[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialAssessmentsState: AssessmentsState = {
  assessments: [],
  attempts: [],
  loading: false,
  saving: false,
  error: null,
};
