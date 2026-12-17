import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { SignedMediaUrl } from '@web-app/services/api-service/media-url-api.service';
import { runAction } from '@web-app/store/shared/facade-runner';
import { MediaUrlActions, SignedUrlRequest } from './media-url.actions';

/** Entry point for short-lived media URLs. Nothing is kept in state: a signed URL expires. */
@Injectable({ providedIn: 'root' })
export class MediaUrlFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  /** One-shot: mint an access-checked URL just before playback or download. */
  getSignedUrl(request: SignedUrlRequest): Observable<SignedMediaUrl> {
    return runAction(
      this.store,
      this.actions$,
      MediaUrlActions.sign({ request }),
      MediaUrlActions.signSuccess.type,
      MediaUrlActions.signFailure.type,
      (action) => action['signed'] as SignedMediaUrl
    );
  }
}
