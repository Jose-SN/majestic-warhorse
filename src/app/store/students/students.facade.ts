import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, finalize, of, shareReplay, take } from 'rxjs';
import { CourseApiResponse, PaginatedResponse, RosterRow } from 'src/app/models/roster.model';
import { StudentListParams, StudentSavePayload } from 'src/app/services/api-service/students-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { rosterKey, rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { StudentsActions } from './students.actions';
import { selectStudentsBy, selectStudentsLoaded } from './students.selectors';

/** Entry point for the students slice. Mirrors the former `StudentsApiService`. */
@Injectable({ providedIn: 'root' })
export class StudentsFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);
  /** In-flight student loads keyed by org+status, so concurrent callers share one request. */
  private readonly inFlightByKey = new Map<string, Observable<RosterRow[]>>();

  /** Synchronous snapshot of a store selector. */
  private snapshot<T>(selector: (state: object) => T): T {
    let value!: T;
    this.store
      .select(selector as never)
      .pipe(take(1))
      .subscribe((v) => (value = v as T));
    return value;
  }

  /** Stream of student rows for an organization + status filter, straight from the store. */
  studentsBy$(organizationId: string, status = ''): Observable<RosterRow[]> {
    return this.store.select(selectStudentsBy(organizationId, status));
  }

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

  /**
   * Student rows for a status filter, loaded once and kept in the store. If the
   * status set is already loaded it is returned from the store; concurrent
   * callers for the same org+status share a single in-flight request. Mutations
   * (save/approve) clear the loaded marks so the next call re-fetches.
   */
  listStudents(params: StudentListParams = {}): Observable<RosterRow[]> {
    const organizationId = params.organization_id ?? '';
    const status = params.status ?? '';
    const key = rosterKey(organizationId, status);

    if (this.snapshot(selectStudentsLoaded(organizationId, status))) {
      return of(this.snapshot(selectStudentsBy(organizationId, status)));
    }

    const inFlight = this.inFlightByKey.get(key);
    if (inFlight) {
      return inFlight;
    }

    const request = runAction(
      this.store,
      this.actions$,
      StudentsActions.loadStudents({ params }),
      StudentsActions.loadStudentsSuccess.type,
      StudentsActions.loadStudentsFailure.type,
      (action) => rosterRowsFrom(action['response'] as PaginatedResponse<RosterRow>)
    ).pipe(
      finalize(() => this.inFlightByKey.delete(key)),
      shareReplay({ bufferSize: 1, refCount: true })
    );

    this.inFlightByKey.set(key, request);
    return request;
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
