import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { MediaUrlApiService } from 'src/app/services/api-service/media-url-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
import { MediaUrlActions } from './media-url.actions';

@Injectable()
export class MediaUrlEffects {
  private readonly actions$ = inject(Actions);
  private readonly mediaUrlApi = inject(MediaUrlApiService);

  sign$ = createEffect(() =>
    this.actions$.pipe(
      ofType(MediaUrlActions.sign),
      switchMap(({ request }) =>
        this.mediaUrlApi.getSignedUrl(request).pipe(
          map((signed) => MediaUrlActions.signSuccess({ signed })),
          catchError((error) => of(MediaUrlActions.signFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );
}
