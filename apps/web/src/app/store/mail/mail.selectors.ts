import { createFeatureSelector, createSelector } from '@ngrx/store';
import { MAIL_FEATURE_KEY, MailState } from './mail.state';

export const selectMailState = createFeatureSelector<MailState>(MAIL_FEATURE_KEY);

export const selectMailSending = createSelector(selectMailState, (state) => state.sending);
export const selectMailError = createSelector(selectMailState, (state) => state.error);
