import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { UserModel } from '@shared-services';
import { CommonService } from '@web-app/shared/services/common.service';
import { CoursesFacade } from '@shared-services/store/courses/courses.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { ContextMode } from '@shared-services/store/session/session.state';
import { CourseDetailsService } from '../course-details/course-details.service';
import { CoursesService } from './courses.service';

describe('CoursesService', () => {
  let service: CoursesService;
  let coursesApi: MockedObject<CoursesFacade>;
  let contextMode: ContextMode | null;
  let role: string;

  beforeEach(() => {
    contextMode = null;
    role = 'student';
    coursesApi = {
      getCourses: vi.fn().mockName('CoursesFacade.getCourses'),
      getStudentCourses: vi.fn().mockName('CoursesFacade.getStudentCourses'),
    } as unknown as typeof coursesApi;
    coursesApi.getCourses.mockReturnValue(of([]));
    coursesApi.getStudentCourses.mockReturnValue(of([]));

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

  it('asks once, with no teacher or organization filter, when the user is on their own', async () => {
    contextMode = 'personal';

    service.getCourseList().subscribe(() => {
      expect(coursesApi.getCourses).toHaveBeenCalledTimes(1);
      const params = vi.mocked(coursesApi.getCourses).mock.lastCall![0];
      expect(params).toEqual({ populateChapters: true, populateFiles: true });
      expect(coursesApi.getStudentCourses).not.toHaveBeenCalled();
    });
  });

  it('does the same for an independent teacher instead of filtering by creator', async () => {
    contextMode = 'personal';
    role = 'teacher';

    service.getCourseList().subscribe(() => {
      const params = vi.mocked(coursesApi.getCourses).mock.lastCall![0] as Record<string, unknown>;
      expect(params['createdBy']).toBeUndefined();
    });
  });
});
