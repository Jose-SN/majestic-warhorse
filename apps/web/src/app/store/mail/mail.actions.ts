import { createActionGroup, props } from '@ngrx/store';
import { SendGmailPayload } from '@web-app/services/api-service/mail-api.service';

export const MailActions = createActionGroup({
  source: 'Mail',
  events: {
    'Send Gmail': props<{ payload: SendGmailPayload }>(),
    'Send Gmail Success': props<{ response: unknown }>(),
    'Send Gmail Failure': props<{ error: string }>(),
  },
});
