import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import {
  CourseDiscussionCreatePayload,
  CourseDiscussionRecord,
} from 'src/app/pages/course-details/model/course-discussion.model';
import { CourseDiscussionsQuery } from 'src/app/services/api-service/course-discussions-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { DiscussionsActions } from './discussions.actions';

/** Entry point for the discussions slice. Mirrors `CourseDiscussionsApiService`. */
@Injectable({ providedIn: 'root' })
export class DiscussionsFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getDiscussions(query: CourseDiscussionsQuery): Observable<CourseDiscussionRecord[]> {
    return runAction(
      this.store,
      this.actions$,
      DiscussionsActions.loadDiscussions({ query }),
      DiscussionsActions.loadDiscussionsSuccess.type,
      DiscussionsActions.loadDiscussionsFailure.type,
      (action) => (action['discussions'] as CourseDiscussionRecord[]) || []
    );
  }

  saveDiscussion(
    payload: CourseDiscussionCreatePayload
  ): Observable<CourseDiscussionRecord | null> {
    return runAction(
      this.store,
      this.actions$,
      DiscussionsActions.saveDiscussion({ payload }),
      DiscussionsActions.saveDiscussionSuccess.type,
      DiscussionsActions.saveDiscussionFailure.type,
      (action) => (action['discussion'] as CourseDiscussionRecord | null) ?? null
    );
  }
}
