export const PRIVACY_FEATURE_KEY = 'privacy';

export interface PrivacyState {
  busy: boolean;
  error: string | null;
}

export const initialPrivacyState: PrivacyState = {
  busy: false,
  error: null,
};
