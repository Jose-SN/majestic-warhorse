import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { CourseDiscussionsApiService } from '@web-app/services/api-service/course-discussions-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { DiscussionsActions } from './discussions.actions';

@Injectable()
export class DiscussionsEffects {
  private readonly actions$ = inject(Actions);
  private readonly discussionsApi = inject(CourseDiscussionsApiService);

  loadDiscussions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(DiscussionsActions.loadDiscussions),
      switchMap(({ query }) =>
        this.discussionsApi.getDiscussions(query).pipe(
          map((discussions) => DiscussionsActions.loadDiscussionsSuccess({ discussions })),
          catchError((error) =>
            of(DiscussionsActions.loadDiscussionsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveDiscussion$ = createEffect(() =>
    this.actions$.pipe(
      ofType(DiscussionsActions.saveDiscussion),
      exhaustMap(({ payload }) =>
        this.discussionsApi.saveDiscussion(payload).pipe(
          map((discussion) => DiscussionsActions.saveDiscussionSuccess({ discussion })),
          catchError((error) =>
            of(DiscussionsActions.saveDiscussionFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
