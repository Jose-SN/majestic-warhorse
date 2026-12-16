import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { CommonService } from 'src/app/shared/services/common.service';
import { CoursesFacade } from 'src/app/store/courses/courses.facade';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { ContextMode } from 'src/app/store/session/session.state';
import { CourseDetailsService } from '../course-details/course-details.service';
import { CoursesService } from './courses.service';

describe('CoursesService', () => {
  let service: CoursesService;
  let coursesApi: jasmine.SpyObj<CoursesFacade>;
  let contextMode: ContextMode | null;
  let role: string;

  beforeEach(() => {
    contextMode = null;
    role = 'student';
    coursesApi = jasmine.createSpyObj<CoursesFacade>('CoursesFacade', [
      'getCourses',
      'getStudentCourses',
    ]);
    coursesApi.getCourses.and.returnValue(of([]));
    coursesApi.getStudentCourses.and.returnValue(of([]));

    TestBed.configureTestingModule({
      providers: [
        CoursesService,
        { provide: CoursesFacade, useValue: coursesApi },
        { provide: CourseDetailsService, useValue: {} },
        {
          provide: SessionFacade,
          useValue: {
            contextMode: () => contextMode,
            loginType: () => 'user',
            organizationId: () => '',
          },
        },
        {
          provide: CommonService,
          useValue: {
            get loginedUserInfo() {
              return { id: 'u1', role } as UserModel;
            },
            isAwaitingOrganizationApproval: () => false,
          },
        },
      ],
    });
    service = TestBed.inject(CoursesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('asks once, with no teacher or organization filter, when the user is on their own', (done) => {
    contextMode = 'personal';

    service.getCourseList().subscribe(() => {
      expect(coursesApi.getCourses).toHaveBeenCalledTimes(1);
      const params = coursesApi.getCourses.calls.mostRecent().args[0];
      expect(params).toEqual({ populateChapters: true, populateFiles: true });
      expect(coursesApi.getStudentCourses).not.toHaveBeenCalled();
      done();
    });
  });

  it('does the same for an independent teacher instead of filtering by creator', (done) => {
    contextMode = 'personal';
    role = 'teacher';

    service.getCourseList().subscribe(() => {
      const params = coursesApi.getCourses.calls.mostRecent().args[0] as Record<string, unknown>;
      expect(params['createdBy']).toBeUndefined();
      done();
    });
  });
});
