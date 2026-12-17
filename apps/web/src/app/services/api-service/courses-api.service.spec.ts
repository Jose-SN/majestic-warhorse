import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { CoursesApiService } from './courses-api.service';

describe('CoursesApiService', () => {
  let service: CoursesApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(CoursesApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
