import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of, switchMap } from 'rxjs';
import { LiveClassesApiService } from '@web-app/services/api-service/live-classes-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { LiveClassesActions } from './live-classes.actions';

@Injectable()
export class LiveClassesEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(LiveClassesApiService);

  loadUpcoming$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadUpcoming),
      exhaustMap(({ userId }) =>
        this.api.getUpcoming(userId).pipe(
          map((classes) => LiveClassesActions.loadUpcomingSuccess({ classes })),
          catchError((error) =>
            of(LiveClassesActions.loadUpcomingFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadByCourse$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadByCourse),
      exhaustMap(({ courseId }) =>
        this.api.getByCourse(courseId).pipe(
          map((classes) => LiveClassesActions.loadByCourseSuccess({ classes })),
          catchError((error) =>
            of(LiveClassesActions.loadByCourseFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadManaged$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadManaged),
      exhaustMap(() =>
        this.api.getManaged().pipe(
          map((classes) => LiveClassesActions.loadManagedSuccess({ classes })),
          catchError((error) =>
            of(LiveClassesActions.loadManagedFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAttendance$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadAttendance),
      switchMap(({ id }) =>
        this.api.getAttendance(id).pipe(
          map((attendance) => LiveClassesActions.loadAttendanceSuccess({ attendance })),
          catchError((error) =>
            of(LiveClassesActions.loadAttendanceFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  schedule$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.schedule),
      exhaustMap(({ input }) =>
        this.api.schedule(input).pipe(
          map((liveClass) => LiveClassesActions.scheduleSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.scheduleFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  setStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.setStatus),
      mergeMap(({ id, status }) =>
        this.api.setStatus(id, status).pipe(
          map((liveClass) => LiveClassesActions.setStatusSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.setStatusFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  join$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.join),
      exhaustMap(({ id }) =>
        this.api.join(id).pipe(
          map((liveClass) => LiveClassesActions.joinSuccess({ liveClass })),
          catchError((error) =>
            of(LiveClassesActions.joinFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  leave$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.leave),
      mergeMap(({ id }) =>
        this.api.leave(id).pipe(
          map(() => LiveClassesActions.leaveSuccess({ id })),
          catchError((error) =>
            of(LiveClassesActions.leaveFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadReplays$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadReplays),
      mergeMap(() =>
        this.api.getReplays().pipe(
          map((replays) => LiveClassesActions.loadReplaysSuccess({ replays })),
          catchError((error) => of(LiveClassesActions.loadReplaysFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  // -- resources -----------------------------------------------------------

  loadResources$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadResources),
      mergeMap(({ id }) =>
        this.api.listResources(id).pipe(
          map((resources) => LiveClassesActions.loadResourcesSuccess({ resources })),
          catchError((error) => of(LiveClassesActions.loadResourcesFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  addResource$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.addResource),
      mergeMap(({ id, title, url, kind }) =>
        this.api.addResource(id, { title, url, kind }).pipe(
          map((resource) => LiveClassesActions.addResourceSuccess({ resource })),
          catchError((error) => of(LiveClassesActions.addResourceFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  deleteResource$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.deleteResource),
      mergeMap(({ resourceId }) =>
        this.api.deleteResource(resourceId).pipe(
          map((id) => LiveClassesActions.deleteResourceSuccess({ resourceId: id })),
          catchError((error) => of(LiveClassesActions.deleteResourceFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  // -- polls ---------------------------------------------------------------

  loadPolls$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadPolls),
      mergeMap(({ id }) =>
        this.api.listPolls(id).pipe(
          map((polls) => LiveClassesActions.loadPollsSuccess({ polls })),
          catchError((error) => of(LiveClassesActions.loadPollsFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  createPoll$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.createPoll),
      mergeMap(({ id, question, options, allowMultiple }) =>
        this.api.createPoll(id, { question, options, allowMultiple }).pipe(
          map((poll) => LiveClassesActions.createPollSuccess({ poll })),
          catchError((error) => of(LiveClassesActions.createPollFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  setPollStatus$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.setPollStatus),
      mergeMap(({ pollId, status }) =>
        this.api.setPollStatus(pollId, status).pipe(
          map((poll) => LiveClassesActions.setPollStatusSuccess({ poll })),
          catchError((error) => of(LiveClassesActions.setPollStatusFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  votePoll$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.votePoll),
      mergeMap(({ pollId, optionIds }) =>
        this.api.votePoll(pollId, optionIds).pipe(
          map((poll) => LiveClassesActions.votePollSuccess({ poll })),
          catchError((error) => of(LiveClassesActions.votePollFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  // -- recordings ----------------------------------------------------------

  loadRecordings$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.loadRecordings),
      mergeMap(({ id }) =>
        this.api.listRecordings(id).pipe(
          map((recordings) => LiveClassesActions.loadRecordingsSuccess({ recordings })),
          catchError((error) => of(LiveClassesActions.loadRecordingsFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  startRecording$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.startRecording),
      mergeMap(({ id, consentObtained, retentionDays }) =>
        this.api.startRecording(id, { consentObtained, retentionDays }).pipe(
          map((recording) => LiveClassesActions.startRecordingSuccess({ recording })),
          catchError((error) => of(LiveClassesActions.startRecordingFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  attachRecording$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.attachRecording),
      mergeMap(({ recordingId, url }) =>
        this.api.attachRecording(recordingId, url).pipe(
          map((recording) => LiveClassesActions.attachRecordingSuccess({ recording })),
          catchError((error) => of(LiveClassesActions.attachRecordingFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  deleteRecording$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.deleteRecording),
      mergeMap(({ recordingId }) =>
        this.api.deleteRecording(recordingId).pipe(
          map((id) => LiveClassesActions.deleteRecordingSuccess({ recordingId: id })),
          catchError((error) => of(LiveClassesActions.deleteRecordingFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );

  // -- moderation ----------------------------------------------------------

  moderate$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LiveClassesActions.moderate),
      mergeMap(({ id, participantIdentity, action }) =>
        this.api.moderate(id, participantIdentity, action).pipe(
          map(() => LiveClassesActions.moderateSuccess({ id })),
          catchError((error) => of(LiveClassesActions.moderateFailure({ error: getErrorMessage(error) })))
        )
      )
    )
  );
}
