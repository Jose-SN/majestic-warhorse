import { IEnrollment } from '@web-app/services/api-service/enrollment-api.service';

export const ENROLLMENT_FEATURE_KEY = 'enrollment';

export interface EnrollmentState {
  /** The current user's enrollments, keyed by course id. */
  enrollments: IEnrollment[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export const initialEnrollmentState: EnrollmentState = {
  enrollments: [],
  loading: false,
  saving: false,
  error: null,
};
