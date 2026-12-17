import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable, firstValueFrom, take } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import { TeacherStudentMapActions } from './teacher-student-map.actions';
import { TeacherStudentRelationship } from './teacher-student-map.state';
import {
  selectTeacherStudentMapLoaded,
  selectTeacherStudentRelationships,
} from './teacher-student-map.selectors';

/** Entry point for the teacher↔student relationship mapping. */
@Injectable({ providedIn: 'root' })
export class TeacherStudentMapFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);
  private loadPromise: Promise<TeacherStudentRelationship[]> | null = null;

  /** Live stream of the relationships from the store. */
  readonly relationships$ = this.store.select(selectTeacherStudentRelationships);

  private snapshot<T>(selector: (state: object) => T): T {
    let value!: T;
    this.store
      .select(selector as never)
      .pipe(take(1))
      .subscribe((v) => (value = v as T));
    return value;
  }

  /**
   * Load the teacher↔student mapping once and keep it in the store. Dashboard
   * org stats and the assign screens all need it, so after the first load this
   * returns the stored mapping instead of a new `teacher-students/get` request.
   * Pass `forceReload` after an assign/unassign.
   */
  loadRelationships(forceReload = false): Promise<TeacherStudentRelationship[]> {
    if (!forceReload && this.snapshot(selectTeacherStudentMapLoaded)) {
      return Promise.resolve(this.snapshot(selectTeacherStudentRelationships));
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }
    this.loadPromise = firstValueFrom(
      runAction(
        this.store,
        this.actions$,
        TeacherStudentMapActions.loadRelationships(),
        TeacherStudentMapActions.loadRelationshipsSuccess.type,
        TeacherStudentMapActions.loadRelationshipsFailure.type,
        (action) => (action['relationships'] as TeacherStudentRelationship[]) || []
      )
    ).finally(() => {
      this.loadPromise = null;
    });
    return this.loadPromise;
  }

  /** Mark the mapping stale so the next load re-fetches (after assign/unassign). */
  invalidate(): void {
    this.store.dispatch(TeacherStudentMapActions.invalidate());
  }
}
