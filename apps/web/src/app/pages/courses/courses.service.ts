import { Injectable } from '@angular/core';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { forkJoin, map, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CoursesFacade } from '@shared-services/store/courses/courses.facade';
import { ICourseList } from '@shared-services';
import { CourseDetailsService } from '../course-details/course-details.service';
import { CommonService } from '@web-app/shared/services/common.service';

@Injectable({
  providedIn: 'root',
})
export class CoursesService {
  private readonly baseParams = {
    populateChapters: true,
    populateFiles: true,
  } as const;

  constructor(
    private session: SessionFacade,
    private coursesApi: CoursesFacade,
    private courseDetailsService: CourseDetailsService,
    private commonService: CommonService
  ) {}

  getCourseList(): Observable<ICourseList[]> {
    const role = this.commonService.loginedUserInfo?.role || '';
    const loginType = this.session.loginType() || '';
    const userId = this.commonService.loginedUserInfo?.id || '';
    const orgId = this.session.organizationId() || '';
    const isOrganization =
      loginType === 'organization' || role === 'organization';

    if (isOrganization && orgId) {
      return this.getOrganizationCourseList(orgId);
    }

    // On their own, the server already limits the list to what the user may see
    // (public, own, approved teachers', enrolled), so one call is enough.
    if (this.session.contextMode() === 'personal') {
      return this.coursesApi.getCourses({ ...this.baseParams }).pipe(
        map((courses) => this.enrichCourses(courses)),
        catchError(() => of([]))
      );
    }

    if (role === 'teacher' && userId) {
      return this.getTeacherCourseList(userId, orgId);
    }

    if (role === 'student' && userId) {
      return this.getStudentCourseList(userId, orgId);
    }

    return this.coursesApi.getCourses({ ...this.baseParams }).pipe(
      map((courses) => this.enrichCourses(courses)),
      catchError(() => of([]))
    );
  }

  /**
   * Organization — 1 call:
   * GET /course/get?organization_id={orgId}
   * → all org courses (public + private), including teacher-created.
   */
  private getOrganizationCourseList(orgId: string): Observable<ICourseList[]> {
    return this.coursesApi
      .getCourses({ ...this.baseParams, organization_id: orgId })
      .pipe(
        map((courses) => this.enrichCourses(courses)),
        catchError(() => of([]))
      );
  }

  /**
   * Teacher — 1 call when org is known:
   * GET /course/get?organization_id={orgId}
   * Keep: access=public OR createdBy=me (public + private).
   * Unapproved: public courses only.
   * Fallback without org: createdBy=me only.
   */
  private getTeacherCourseList(userId: string, orgId: string): Observable<ICourseList[]> {
    const publicOnly = this.commonService.isAwaitingOrganizationApproval();

    if (!orgId) {
      return this.coursesApi
        .getCourses({ ...this.baseParams, createdBy: userId })
        .pipe(
          map((courses) =>
            this.enrichCourses(
              publicOnly ? courses.filter((course) => course.access !== 'private') : courses
            )
          ),
          catchError(() => of([]))
        );
    }

    return this.coursesApi
      .getCourses({ ...this.baseParams, organization_id: orgId })
      .pipe(
        map((courses) =>
          this.enrichCourses(
            courses.filter((course) => {
              if (publicOnly) {
                return course.access !== 'private';
              }
              return course.access !== 'private' || this.courseCreatorId(course) === userId;
            })
          )
        ),
        catchError(() => of([]))
      );
  }

  /**
   * Student — 2 calls:
   * 1) GET /course/student/:id?organization_id=  (assigned teachers, public + private)
   * 2) GET /course/get?organization_id={orgId}&access=public
   * Unapproved: public org courses only.
   */
  private getStudentCourseList(userId: string, orgId: string): Observable<ICourseList[]> {
    const publicOnly = this.commonService.isAwaitingOrganizationApproval();

    const orgPublic$ = orgId
      ? this.coursesApi
          .getCourses({
            ...this.baseParams,
            organization_id: orgId,
            access: 'public',
          })
          .pipe(catchError(() => of([] as ICourseList[])))
      : of([] as ICourseList[]);

    if (publicOnly) {
      return orgPublic$.pipe(map((courses) => this.enrichCourses(courses)));
    }

    const teacherCourses$ = this.coursesApi
      .getStudentCourses(userId, orgId)
      .pipe(catchError(() => of([] as ICourseList[])));

    return forkJoin({ teacherCourses: teacherCourses$, orgPublic: orgPublic$ }).pipe(
      map(({ teacherCourses, orgPublic }) =>
        this.enrichCourses(this.mergeCoursesById(teacherCourses, orgPublic))
      )
    );
  }

  async fetchCoursesForCurrentUser(): Promise<ICourseList[]> {
    return new Promise((resolve) => {
      this.getCourseList().subscribe({
        next: (courses) => resolve(courses),
        error: () => resolve([]),
      });
    });
  }

  /**
   * Resolve a single course by id using the same role-aware, enriched list the
   * courses page reads. Used by the course-details page on refresh or a deep
   * link, when the course was not handed over in router state.
   */
  async getCourseById(courseId: string): Promise<ICourseList | null> {
    if (!courseId) {
      return null;
    }
    const courses = await this.fetchCoursesForCurrentUser();
    return courses.find((course) => course.id === courseId) ?? null;
  }

  private courseCreatorId(course: ICourseList): string {
    const createdBy = course?.createdBy as unknown;
    if (!createdBy) return '';
    if (typeof createdBy === 'string') return createdBy.trim();
    return String((createdBy as { id?: string }).id || '').trim();
  }

  private mergeCoursesById(...lists: ICourseList[][]): ICourseList[] {
    const byId = new Map<string, ICourseList>();
    lists.flat().forEach((course) => {
      if (!course?.id) return;
      if (!byId.has(course.id)) {
        byId.set(course.id, course);
      }
    });
    return Array.from(byId.values());
  }

  private enrichCourses(courseLists: ICourseList[]): ICourseList[] {
    if (!courseLists.length) {
      return [];
    }
    const userId = this.commonService.loginedUserInfo?.id;
    const statusList = this.courseDetailsService.courseStatusList;
    // Build new course objects rather than mutating in place: these come from
    // the (frozen) courses store, so assigning onto them throws.
    return courseLists.map((course) => {
      const chapters = course.chapterDetails ?? [];
      if (!chapters.length) {
        return course;
      }
      let completedLessonCount = 0;
      chapters.forEach((chapterDetails) => {
        const chapterCompleted = chapterDetails.fileDetails?.every((fileDetails) =>
          statusList.find(
            (courseStatus) =>
              courseStatus.parentId === fileDetails.id &&
              +courseStatus.percentage === 100 &&
              (!userId || courseStatus.createdBy === userId)
          )
        );
        if (chapterCompleted) {
          completedLessonCount += 1;
        }
      });
      return {
        ...course,
        chapterCompletedCount: completedLessonCount,
        courseStatusLevel: this.courseDetailsService.resolveCourseStatusLevel(
          course,
          statusList,
          userId
        ),
        completionPercent: `${Math.round((completedLessonCount / chapters.length) * 100)}%`,
      };
    });
  }
}
