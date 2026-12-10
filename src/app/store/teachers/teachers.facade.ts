import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, finalize, of, shareReplay, take } from 'rxjs';
import { CourseApiResponse, PaginatedResponse, RosterRow } from 'src/app/models/roster.model';
import { TeacherListParams, TeacherSavePayload } from 'src/app/services/api-service/teachers-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { rosterKey, rosterRowsFrom } from 'src/app/store/shared/roster.util';
import { TeachersActions } from './teachers.actions';
import { selectTeachersBy, selectTeachersLoaded } from './teachers.selectors';

/** Entry point for the teachers slice. Mirrors the former `TeachersApiService`. */
@Injectable({ providedIn: 'root' })
export class TeachersFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);
  /** In-flight teacher loads keyed by status, so concurrent callers share one request. */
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

  /** Stream of teacher rows for an organization + status filter, straight from the store. */
  teachersBy$(organizationId: string, status = ''): Observable<RosterRow[]> {
    return this.store.select(selectTeachersBy(organizationId, status));
  }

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

  /**
   * Teacher rows for a status filter, loaded once and kept in the store. If the
   * status set is already loaded it is returned from the store; concurrent
   * callers for the same status share a single in-flight request. Mutations
   * (save/approve) clear the loaded marks so the next call re-fetches.
   */
  listTeachers(params: TeacherListParams = {}): Observable<RosterRow[]> {
    const organizationId = params.organization_id ?? '';
    const status = params.status ?? '';
    const key = rosterKey(organizationId, status);

    if (this.snapshot(selectTeachersLoaded(organizationId, status))) {
      return of(this.snapshot(selectTeachersBy(organizationId, status)));
    }

    const inFlight = this.inFlightByKey.get(key);
    if (inFlight) {
      return inFlight;
    }

    const request = runAction(
      this.store,
      this.actions$,
      TeachersActions.loadTeachers({ params }),
      TeachersActions.loadTeachersSuccess.type,
      TeachersActions.loadTeachersFailure.type,
      (action) => rosterRowsFrom(action['response'] as PaginatedResponse<RosterRow>)
    ).pipe(
      finalize(() => this.inFlightByKey.delete(key)),
      shareReplay({ bufferSize: 1, refCount: true })
    );

    this.inFlightByKey.set(key, request);
    return request;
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
