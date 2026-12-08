import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, of, switchMap } from 'rxjs';
import { ReportingApiService } from 'src/app/services/api-service/reporting-api.service';
import { getErrorMessage } from 'src/app/store/iam/iam.utils';
import { ReportingActions } from './reporting.actions';

@Injectable()
export class ReportingEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(ReportingApiService);

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ReportingActions.load),
      switchMap(({ organizationId, createdBy }) =>
        this.api.getCourseReport(organizationId, createdBy).pipe(
          map((report) => ReportingActions.loadSuccess({ report })),
          catchError((error) =>
            of(ReportingActions.loadFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );

  loadAssessments$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ReportingActions.loadAssessments),
      switchMap(() =>
        this.api.getAssessmentReport().pipe(
          map((assessments) => ReportingActions.loadAssessmentsSuccess({ assessments })),
          catchError((error) =>
            of(ReportingActions.loadAssessmentsFailure({ error: getErrorMessage(error) }))
          )
        )
      )
    )
  );
}
