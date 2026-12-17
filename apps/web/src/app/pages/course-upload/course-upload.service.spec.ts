import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { CourseUploadService } from './course-upload.service';

describe('CourseUploadService', () => {
  let service: CourseUploadService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(CourseUploadService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
