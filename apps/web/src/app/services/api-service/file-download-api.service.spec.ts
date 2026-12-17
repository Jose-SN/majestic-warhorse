import { TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { FileDownloadApiService } from './file-download-api.service';

describe('FileDownloadApiService', () => {
  let service: FileDownloadApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppTesting()] });
    service = TestBed.inject(FileDownloadApiService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
