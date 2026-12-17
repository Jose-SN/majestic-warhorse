import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { AssignTeacherService } from '@web-app/components/assign-teachers/assign-teacher.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { TeacherStudentMapActions } from './teacher-student-map.actions';

@Injectable()
export class TeacherStudentMapEffects {
  private readonly actions$ = inject(Actions);
  private readonly assignTeacherService = inject(AssignTeacherService);

  loadRelationships$ = createEffect(() =>
    this.actions$.pipe(
      ofType(TeacherStudentMapActions.loadRelationships),
      // exhaustMap: ignore overlapping loads while one request is in flight.
      exhaustMap(() =>
        this.assignTeacherService.getAllTeacherStudentRelationships().pipe(
          map((response) => {
            const data = (response as { data?: unknown })?.data ?? response;
            return TeacherStudentMapActions.loadRelationshipsSuccess({
              relationships: Array.isArray(data) ? data : [],
            });
          }),
          catchError((error) =>
            of(TeacherStudentMapActions.loadRelationshipsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
