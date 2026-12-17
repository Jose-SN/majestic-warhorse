import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideAppTesting } from 'src/testing/app-test-providers';
import { environment } from 'src/environments/environment';

import { TeacherStudentsApiService } from './teacher-students-api.service';

describe('TeacherStudentsApiService', () => {
  const base = `${environment.majesticWarhorseApi}teacher-students/`;
  let api: TeacherStudentsApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    api = TestBed.inject(TeacherStudentsApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('posts an assignment body to assign-teachers', () => {
    const body = { organization_id: 'o1', assignments: [] };
    api.assignTeachers(body).subscribe();

    const req = http.expectOne(`${base}assign-teachers`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  });

  it('adds the organization to the roster lookups when there is one', () => {
    api.getTeachersOfStudent('s1', 'o 1').subscribe();
    http.expectOne(`${base}student/s1/teachers?organization_id=o%201`).flush({});

    api.getStudentsOfTeacher('t1', '').subscribe();
    http.expectOne(`${base}teacher/t1/students`).flush({});
  });
});
