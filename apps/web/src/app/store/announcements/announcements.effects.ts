import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { AnnouncementsApiService } from '@web-app/services/api-service/announcements-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { AnnouncementsActions } from './announcements.actions';

@Injectable()
export class AnnouncementsEffects {
  private readonly actions$ = inject(Actions);
  private readonly announcementsApi = inject(AnnouncementsApiService);

  loadAnnouncements$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AnnouncementsActions.loadAnnouncements),
      switchMap(({ courseId }) =>
        this.announcementsApi.getByCourse(courseId).pipe(
          map((announcements) =>
            AnnouncementsActions.loadAnnouncementsSuccess({ announcements })
          ),
          catchError((error) =>
            of(AnnouncementsActions.loadAnnouncementsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  createAnnouncement$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AnnouncementsActions.createAnnouncement),
      exhaustMap(({ courseId, createdBy, title, body }) =>
        this.announcementsApi.create({ courseId, createdBy, title, body }).pipe(
          map((announcement) => AnnouncementsActions.createAnnouncementSuccess({ announcement })),
          catchError((error) =>
            of(AnnouncementsActions.createAnnouncementFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  deleteAnnouncement$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AnnouncementsActions.deleteAnnouncement),
      exhaustMap(({ id }) =>
        this.announcementsApi.remove(id).pipe(
          map(() => AnnouncementsActions.deleteAnnouncementSuccess({ id })),
          catchError((error) =>
            of(AnnouncementsActions.deleteAnnouncementFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
