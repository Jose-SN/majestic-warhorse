import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import {
  JoinCodeOwner,
  TeacherLinkTarget,
} from '@web-app/services/api-service/teacher-links-api.service';
import { runAction } from '@web-app/store/shared/facade-runner';
import { TeacherLinksActions } from './teacher-links.actions';
import * as S from './teacher-links.selectors';

/**
 * Entry point for personal teacher-student links: finding a teacher, asking to
 * join, and (for an independent teacher) answering requests and sharing a join code.
 */
@Injectable({ providedIn: 'root' })
export class TeacherLinksFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly myTeachers$ = this.store.select(S.selectMyTeachers);
  readonly approvedTeachers$ = this.store.select(S.selectApprovedTeachers);
  readonly pendingTeacherRequests$ = this.store.select(S.selectPendingTeacherRequests);
  readonly studentRequests$ = this.store.select(S.selectStudentRequests);
  readonly approvedStudents$ = this.store.select(S.selectApprovedStudents);
  readonly discoverable$ = this.store.select(S.selectDiscoverableTeachers);
  readonly joinCode$ = this.store.select(S.selectJoinCode);
  readonly loaded$ = this.store.select(S.selectTeacherLinksLoaded);
  readonly loading$ = this.store.select(S.selectTeacherLinksLoading);
  readonly discovering$ = this.store.select(S.selectTeacherLinksDiscovering);
  readonly submitting$ = this.store.select(S.selectTeacherLinksSubmitting);
  readonly error$ = this.store.select(S.selectTeacherLinksError);

  loadConnections(): void {
    this.store.dispatch(TeacherLinksActions.loadConnections());
  }

  discoverTeachers(query: string): void {
    this.store.dispatch(TeacherLinksActions.discoverTeachers({ query }));
  }

  /** Ask a teacher to accept me. Resolves with whether a new request was created. */
  requestLink(target: TeacherLinkTarget): Observable<{ created: boolean }> {
    return runAction(
      this.store,
      this.actions$,
      TeacherLinksActions.requestLink({ target }),
      TeacherLinksActions.requestLinkSuccess.type,
      TeacherLinksActions.requestLinkFailure.type,
      (action) => ({ created: !!action['created'] })
    );
  }

  approve(linkId: string): void {
    this.store.dispatch(TeacherLinksActions.decideRequest({ linkId, decision: 'approve' }));
  }

  reject(linkId: string): void {
    this.store.dispatch(TeacherLinksActions.decideRequest({ linkId, decision: 'reject' }));
  }

  /** Cancel my request, leave a teacher, or remove a student. */
  removeLink(linkId: string): void {
    this.store.dispatch(TeacherLinksActions.removeLink({ linkId }));
  }

  loadJoinCode(): void {
    this.store.dispatch(TeacherLinksActions.loadJoinCode());
  }

  rotateJoinCode(): void {
    this.store.dispatch(TeacherLinksActions.rotateJoinCode());
  }

  /** Whose code is this? Used by the /join/:code page before asking. */
  resolveJoinCode(code: string): Observable<JoinCodeOwner> {
    return runAction(
      this.store,
      this.actions$,
      TeacherLinksActions.resolveJoinCode({ code }),
      TeacherLinksActions.resolveJoinCodeSuccess.type,
      TeacherLinksActions.resolveJoinCodeFailure.type,
      (action) => action['owner'] as JoinCodeOwner
    );
  }

  reset(): void {
    this.store.dispatch(TeacherLinksActions.reset());
  }
}
