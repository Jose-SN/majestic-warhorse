import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { MediaUrlApiService } from './media-url-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { environment } from '@web-env/environment';
import { provideTestEnvironment } from '@web-testing/app-test-providers';

describe('MediaUrlApiService', () => {
  let service: MediaUrlApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        MediaUrlApiService,
        provideTestEnvironment(),
        { provide: CommonService, useValue: { handleError: () => () => [] } },
      ],
    });
    service = TestBed.inject(MediaUrlApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('posts the key and course id to file/signed-url and returns the url', () => {
    let result: { url: string } | undefined;
    service.getSignedUrl({ fileUrl: 'video-file/v.mp4', courseId: 'c1' }).subscribe((r) => {
      result = r;
    });

    const req = httpMock.expectOne(`${environment.majesticWarhorseApi}file/signed-url`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.course_id).toBe('c1');
    expect(req.request.body.fileUrl).toBe('video-file/v.mp4');

    req.flush({ url: 'https://signed.example.com/x', expiresIn: 900, expiresAt: null });
    expect(result?.url).toBe('https://signed.example.com/x');
  });
});
