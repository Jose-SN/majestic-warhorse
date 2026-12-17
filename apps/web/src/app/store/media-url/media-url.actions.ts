import { createActionGroup, props } from '@ngrx/store';
import { SignedMediaUrl } from '@web-app/services/api-service/media-url-api.service';

export interface SignedUrlRequest {
  key?: string;
  fileUrl?: string;
  courseId?: string;
}

export const MediaUrlActions = createActionGroup({
  source: 'Media Url',
  events: {
    'Sign': props<{ request: SignedUrlRequest }>(),
    'Sign Success': props<{ signed: SignedMediaUrl }>(),
    'Sign Failure': props<{ error: string }>(),
  },
});
