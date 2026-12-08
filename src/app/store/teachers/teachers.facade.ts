import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { CourseApiResponse, PaginatedResponse, RosterRow } from 'src/app/models/roster.model';
import { TeacherListParams, TeacherSavePayload } from 'src/app/services/api-service/teachers-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { TeachersActions } from './teachers.actions';

/** Entry point for the teachers slice. Mirrors the former `TeachersApiService`. */
@Injectable({ providedIn: 'root' })
export class TeachersFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getTeachers(params: TeacherListParams = {}): Observable<PaginatedResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      TeachersActions.loadTeachers({ params }),
      TeachersActions.loadTeachersSuccess.type,
      TeachersActions.loadTeachersFailure.type,
      (action) => action['response'] as PaginatedResponse<RosterRow>
    );
  }

  listTeachers(params: TeacherListParams = {}): Observable<RosterRow[]> {
    return runAction(
      this.store,
      this.actions$,
      TeachersActions.loadTeachers({ params }),
      TeachersActions.loadTeachersSuccess.type,
      TeachersActions.loadTeachersFailure.type,
      (action) => rosterRowsFrom(action['response'] as PaginatedResponse<RosterRow>)
    );
  }

  saveTeacher(payload: TeacherSavePayload): Observable<CourseApiResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      TeachersActions.saveTeacher({ payload }),
      TeachersActions.saveTeacherSuccess.type,
      TeachersActions.saveTeacherFailure.type,
      (action) => action['response'] as CourseApiResponse<RosterRow>
    );
  }

  approveTeacher(rosterRowId: string, status = 'active'): Observable<CourseApiResponse<RosterRow>> {
    return runAction(
      this.store,
      this.actions$,
      TeachersActions.approveTeacher({ rosterRowId, status }),
      TeachersActions.approveTeacherSuccess.type,
      TeachersActions.approveTeacherFailure.type,
      (action) => action['response'] as CourseApiResponse<RosterRow>
    );
  }

  approveTeachersBulk(ids: string[], status = 'active'): Observable<CourseApiResponse<unknown>> {
    return runAction(
      this.store,
      this.actions$,
      TeachersActions.approveTeachersBulk({ ids, status }),
      TeachersActions.approveTeachersBulkSuccess.type,
      TeachersActions.approveTeachersBulkFailure.type,
      (action) => action['response'] as CourseApiResponse<unknown>
    );
  }
}
