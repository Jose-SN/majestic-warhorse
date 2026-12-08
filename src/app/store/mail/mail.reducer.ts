import { createReducer, on } from '@ngrx/store';
import { MailActions } from './mail.actions';
import { initialMailState } from './mail.state';

export const mailReducer = createReducer(
  initialMailState,

  on(MailActions.sendGmail, (state) => ({
    ...state,
    sending: true,
    error: null,
  })),
  on(MailActions.sendGmailSuccess, (state) => ({
    ...state,
    sending: false,
    error: null,
  })),
  on(MailActions.sendGmailFailure, (state, { error }) => ({
    ...state,
    sending: false,
    error,
  }))
);
