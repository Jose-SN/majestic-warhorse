export const LIVE_CLASSES_FEATURE_KEY = 'liveClasses';

export interface LiveClassesState {
  busy: boolean;
  error: string | null;
}

export const initialLiveClassesState: LiveClassesState = {
  busy: false,
  error: null,
};
