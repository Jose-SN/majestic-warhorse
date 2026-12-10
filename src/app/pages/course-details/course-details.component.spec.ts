import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';

import { of } from 'rxjs';

import { CourseDetailsComponent } from './course-details.component';
import { MediaUrlApiService } from 'src/app/services/api-service/media-url-api.service';

describe('CourseDetailsComponent', () => {
  let component: CourseDetailsComponent;
  let fixture: ComponentFixture<CourseDetailsComponent>;
  let mediaUrlApi: jasmine.SpyObj<MediaUrlApiService>;

  beforeEach(async () => {
    mediaUrlApi = jasmine.createSpyObj<MediaUrlApiService>('MediaUrlApiService', {
      getSignedUrl: of({ url: 'signed://x', expiresIn: 900, expiresAt: null }),
    });

    await TestBed.configureTestingModule({
      imports: [
        CourseDetailsComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        StoreModule.forRoot({}),
        EffectsModule.forRoot([]),
      ],
      providers: [
        // The page reads the course id from the route; with no id it resolves
        // nothing and redirects, which is enough to instantiate the component.
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '' }) } },
        },
        { provide: MediaUrlApiService, useValue: mediaUrlApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CourseDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('mints a signed playback url for the selected video with the course id', () => {
    (component as unknown as { selectedCourseInfo: unknown }).selectedCourseInfo = {
      id: 'c1',
      chapterDetails: [],
    };
    mediaUrlApi.getSignedUrl.calls.reset();

    component.changeVideoUrl({ id: 'v1', fileURL: 'video-file/v.mp4', description: '' } as never);

    expect(mediaUrlApi.getSignedUrl).toHaveBeenCalledWith({
      fileUrl: 'video-file/v.mp4',
      courseId: 'c1',
    });
    expect(component.playbackUrl).toBe('signed://x');
  });

  it('re-mints only once on repeated playback errors', () => {
    (component as unknown as { selectedCourseInfo: unknown }).selectedCourseInfo = {
      id: 'c1',
      chapterDetails: [],
    };
    component.activeVideoInfo = { id: 'v1', fileURL: 'video-file/v.mp4' } as never;
    mediaUrlApi.getSignedUrl.calls.reset();

    component.onPlaybackError();
    component.onPlaybackError();

    expect(mediaUrlApi.getSignedUrl).toHaveBeenCalledTimes(1);
  });
});
