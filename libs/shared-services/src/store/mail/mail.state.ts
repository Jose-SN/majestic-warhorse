export const MAIL_FEATURE_KEY = 'mail';

export interface MailState {
  sending: boolean;
  error: string | null;
}

export const initialMailState: MailState = {
  sending: false,
  error: null,
};
