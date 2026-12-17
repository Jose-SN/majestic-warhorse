import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { RegistrationPageService } from './registration-page.service';

describe('RegistrationPageService', () => {
  let service: RegistrationPageService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(RegistrationPageService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
