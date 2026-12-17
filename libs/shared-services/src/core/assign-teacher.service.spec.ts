import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { AssignTeacherService } from './assign-teacher.service';

describe('AssignTeacherService', () => {
  let service: AssignTeacherService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(AssignTeacherService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
