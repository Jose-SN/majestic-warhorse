import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, mergeMap, of } from 'rxjs';
import { StudentsApiService } from '@web-app/services/api-service/students-api.service';
import { getErrorMessage } from '@web-app/store/iam/iam.utils';
import { rosterKey } from '@web-app/store/shared/roster.util';
import { StudentsActions } from './students.actions';

@Injectable()
export class StudentsEffects {
  private readonly actions$ = inject(Actions);
  private readonly studentsApi = inject(StudentsApiService);

  loadStudents$ = createEffect(() =>
    this.actions$.pipe(
      ofType(StudentsActions.loadStudents),
      mergeMap(({ params }) =>
        this.studentsApi.getStudents(params).pipe(
          map((response) =>
            StudentsActions.loadStudentsSuccess({
              key: rosterKey(params.organization_id, params.status),
              response,
            })
          ),
          catchError((error) =>
            of(StudentsActions.loadStudentsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  saveStudent$ = createEffect(() =>
    this.actions$.pipe(
      ofType(StudentsActions.saveStudent),
      exhaustMap(({ payload }) =>
        this.studentsApi.saveStudent(payload).pipe(
          map((response) => StudentsActions.saveStudentSuccess({ response })),
          catchError((error) =>
            of(StudentsActions.saveStudentFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  approveStudent$ = createEffect(() =>
    this.actions$.pipe(
      ofType(StudentsActions.approveStudent),
      exhaustMap(({ rosterRowId, status }) =>
        this.studentsApi.approveStudent(rosterRowId, status).pipe(
          map((response) => StudentsActions.approveStudentSuccess({ response })),
          catchError((error) =>
            of(StudentsActions.approveStudentFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  approveStudentsBulk$ = createEffect(() =>
    this.actions$.pipe(
      ofType(StudentsActions.approveStudentsBulk),
      exhaustMap(({ ids, status }) =>
        this.studentsApi.approveStudentsBulk(ids, status).pipe(
          map((response) => StudentsActions.approveStudentsBulkSuccess({ response })),
          catchError((error) =>
            of(StudentsActions.approveStudentsBulkFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
