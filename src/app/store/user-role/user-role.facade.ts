import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { CourseApiResponse, UserRoleOverview } from 'src/app/models/roster.model';
import { ICapabilityMatrix, MyLearningContext, UserRoleSavePayload } from 'src/app/services/api-service/user-role-api.service';
import { runAction } from 'src/app/store/shared/facade-runner';
import { UserRoleActions } from './user-role.actions';

/** Entry point for the user-role slice. Mirrors the former `UserRoleApiService`. */
@Injectable({ providedIn: 'root' })
export class UserRoleFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  getOverview(organizationId: string, userId: string): Observable<UserRoleOverview | null> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.loadOverview({ organizationId, userId }),
      UserRoleActions.loadOverviewSuccess.type,
      UserRoleActions.loadOverviewFailure.type,
      (action) => (action['overview'] as UserRoleOverview | null) ?? null
    );
  }

  getPermissions(organizationId: string, userId: string): Observable<string[]> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.loadPermissions({ organizationId, userId }),
      UserRoleActions.loadPermissionsSuccess.type,
      UserRoleActions.loadPermissionsFailure.type,
      (action) => (action['permissions'] as string[]) || []
    );
  }

  /** The caller's server-resolved context (mode, roles, permissions) for the current headers. */
  myContext(): Observable<MyLearningContext> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.loadMyContext(),
      UserRoleActions.loadMyContextSuccess.type,
      UserRoleActions.loadMyContextFailure.type,
      (action) => action['context'] as MyLearningContext
    );
  }

  /** Self-serve: become an independent teacher. Resolves `created: false` if already one. */
  becomeTeacher(): Observable<{ created: boolean }> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.becomeTeacher(),
      UserRoleActions.becomeTeacherSuccess.type,
      UserRoleActions.becomeTeacherFailure.type,
      (action) => ({ created: !!action['created'] })
    );
  }

  /** One-shot: roles and the capabilities each holds (read-only). */
  capabilityMatrix(): Observable<ICapabilityMatrix> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.loadCapabilityMatrix(),
      UserRoleActions.loadCapabilityMatrixSuccess.type,
      UserRoleActions.loadCapabilityMatrixFailure.type,
      (action) => action['matrix'] as ICapabilityMatrix
    );
  }

  saveRole(payload: UserRoleSavePayload): Observable<CourseApiResponse<unknown>> {
    return runAction(
      this.store,
      this.actions$,
      UserRoleActions.saveRole({ payload }),
      UserRoleActions.saveRoleSuccess.type,
      UserRoleActions.saveRoleFailure.type,
      (action) => action['response'] as CourseApiResponse<unknown>
    );
  }
}
