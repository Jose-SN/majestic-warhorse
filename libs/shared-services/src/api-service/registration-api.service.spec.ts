import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { RegistrationApiService } from './registration-api.service';

describe('RegistrationApiService', () => {
  let service: RegistrationApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(RegistrationApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
