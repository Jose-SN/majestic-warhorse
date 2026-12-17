import { TestBed } from '@angular/core/testing';
import { environment } from '@web-env/environment';
import { provideTestEnvironment } from '@web-testing/app-test-providers';

import { AppService } from './app.service';

describe('AppService', () => {
  let service: AppService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestEnvironment()] });
    service = TestBed.inject(AppService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('reports the version from the provided environment', () => {
    expect(service.getAppVersion()).toBe(environment.appVersion);
  });
});
