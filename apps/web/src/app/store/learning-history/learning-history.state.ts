import {
  ILearningHistory,
  IOrgOverview,
  ITeacherRoster,
} from '@web-app/services/api-service/learning-history-api.service';

export const LEARNING_HISTORY_FEATURE_KEY = 'learningHistory';

export interface LearningHistoryState {
  /** Whose history `history` holds; a load for someone else clears it first. */
  userId: string | null;
  history: ILearningHistory | null;
  loading: boolean;
  error: string | null;
  /** Whose roster `roster` holds. */
  rosterTeacherId: string | null;
  roster: ITeacherRoster | null;
  rosterLoading: boolean;
  rosterError: string | null;
  orgOverview: IOrgOverview | null;
  orgOverviewLoading: boolean;
  orgOverviewError: string | null;
}

export const initialLearningHistoryState: LearningHistoryState = {
  userId: null,
  history: null,
  loading: false,
  error: null,
  rosterTeacherId: null,
  roster: null,
  rosterLoading: false,
  rosterError: null,
  orgOverview: null,
  orgOverviewLoading: false,
  orgOverviewError: null,
};
