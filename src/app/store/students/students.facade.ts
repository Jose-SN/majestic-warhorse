import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { CourseApiResponse, PaginatedResponse, RosterRow } from 'src/app/models/roster.model';
import { StudentListParams, StudentSavePayload } from 'src/app/services/api-service/students-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { StudentsActions } from './students.actions';

/** Entry point for the students slice. Mirrors the former `StudentsApiService`. */
@Injectable({ providedIn: 'root' })
export class StudentsFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getStudents(params: StudentListParams = {}): Observable<PaginatedResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      StudentsActions.loadStudents({ params }),
      StudentsActions.loadStudentsSuccess.type,
      StudentsActions.loadStudentsFailure.type,
      (action) => action['response'] as PaginatedResponse<RosterRow>
    );
  }

  listStudents(params: StudentListParams = {}): Observable<RosterRow[]> {
    return runAction(
      this.store,
      this.actions$,
      StudentsActions.loadStudents({ params }),
      StudentsActions.loadStudentsSuccess.type,
      StudentsActions.loadStudentsFailure.type,
      (action) => rosterRowsFrom(action['response'] as PaginatedResponse<RosterRow>)
    );
  }

  saveStudent(payload: StudentSavePayload): Observable<CourseApiResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      StudentsActions.saveStudent({ payload }),
      StudentsActions.saveStudentSuccess.type,
      StudentsActions.saveStudentFailure.type,
      (action) => action['response'] as CourseApiResponse<RosterRow>
    );
  }

  approveStudent(rosterRowId: string, status = 'active'): Observable<CourseApiResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      StudentsActions.approveStudent({ rosterRowId, status }),
      StudentsActions.approveStudentSuccess.type,
      StudentsActions.approveStudentFailure.type,
      (action) => action['response'] as CourseApiResponse<RosterRow>
    );
  }

  approveStudentsBulk(ids: string[], status = 'active'): Observable<CourseApiResponse<unknown>> {
    return runAction(
      this.store,
      this.actions$,
      StudentsActions.approveStudentsBulk({ ids, status }),
      StudentsActions.approveStudentsBulkSuccess.type,
      StudentsActions.approveStudentsBulkFailure.type,
      (action) => action['response'] as CourseApiResponse<unknown>
    );
  }
}
