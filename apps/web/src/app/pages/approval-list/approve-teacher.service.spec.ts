import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { ApproveTeacherService } from './approve-teacher.service';

describe('ApproveTeacherService', () => {
  let service: ApproveTeacherService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(ApproveTeacherService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
