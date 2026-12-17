import { Injectable } from '@angular/core';
import { CoursesFacade } from '@shared-services/store/courses/courses.facade';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { TeacherStudentMapFacade } from '@shared-services/store/teacher-student-map/teacher-student-map.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';

/**
 * Warms the shared store data once per authenticated session so pages read from
 * the store instead of each fetching on their own. Both entry points call this:
 * a hard refresh (AppComponent) and a fresh login (PostLoginWorkflowService).
 * Every loader is deduped (store-backed), so calling it on both paths is safe.
 */
@Injectable({ providedIn: 'root' })
export class AppDataBootstrapService {
  constructor(
    private coursesFacade: CoursesFacade,
    private rosterDisplay: RosterDisplayService,
    private teacherStudentMapFacade: TeacherStudentMapFacade,
    private session: SessionFacade,
    private commonService: CommonService
  ) {}

  loadCoreData(): void {
    // Course list (course/get): the dashboard and course pages all read it.
    this.coursesFacade.loadCourses();

    // Course status list (status/get): drives completion % and ratings.
    // Mirrors CourseDetailsService.getOrganizationStatusQuery(): scope statuses
    // to the active organization when known, otherwise load all.
    const organizationId =
      this.session.organizationId() || this.commonService.loginedUserInfo?.organization_id || '';
    this.coursesFacade.loadCourseStatusList(
      organizationId ? { organization_id: organizationId } : {}
    );

    // Organization accounts need the rosters and their mapping across the
    // teacher/student list and assignment pages, so warm them once here. Each
    // loader is deduped (store-backed), so the pages reuse this instead of
    // fetching again. Other roles don't see these lists, so skip the requests.
    const role = this.commonService.loginedUserInfo?.role || this.session.loginType();
    if (organizationId && role === 'organization') {
      // Statuses match what the dashboard overview reads, so these dedupe with
      // the overview's own loads instead of firing a second request:
      // teachers 'active' and the full student roster ('') for join-date stats.
      void this.rosterDisplay.loadTeachers(organizationId, 'active'); // teachers/get
      void this.rosterDisplay.loadStudents(organizationId, ''); // students/get
      void this.teacherStudentMapFacade.loadRelationships(); // teacher-students/get
    }
  }
}
