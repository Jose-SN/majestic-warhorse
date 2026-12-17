import { ILiveClass } from '@web-app/services/api-service/live-classes-api.service';

export const LIVE_CLASSES_FEATURE_KEY = 'liveClasses';

export interface LiveClassesState {
  busy: boolean;
  error: string | null;
  /** The current user's upcoming classes; null until first loaded. */
  upcoming: ILiveClass[] | null;
}

export const initialLiveClassesState: LiveClassesState = {
  busy: false,
  error: null,
  upcoming: null,
};
