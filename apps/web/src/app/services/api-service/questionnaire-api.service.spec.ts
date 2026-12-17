import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { QuestionnaireApiService } from './questionnaire-api.service';

describe('QuestionnaireApiService', () => {
  let service: QuestionnaireApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(QuestionnaireApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
