import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';
import { provideToastr } from 'ngx-toastr';
import { StarRatingModule } from 'angular-star-rating';

import { of } from 'rxjs';

import { CourseDetailsComponent } from './course-details.component';
import { MediaUrlFacade } from 'src/app/store/media-url/media-url.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { UserModel } from 'src/app/pages/login-page/model/user-model';

describe('CourseDetailsComponent', () => {
  let component: CourseDetailsComponent;
  let fixture: ComponentFixture<CourseDetailsComponent>;
  let mediaUrlApi: MockedObject<MediaUrlFacade>;

  beforeEach(async () => {
    mediaUrlApi = {
      getSignedUrl: vi
        .fn()
        .mockName('MediaUrlFacade.getSignedUrl')
        .mockReturnValue(of({ url: 'signed://x', expiresIn: 900, expiresAt: null })),
    } as unknown as typeof mediaUrlApi;

    await TestBed.configureTestingModule({
      imports: [
        CourseDetailsComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        StoreModule.forRoot({}),
        EffectsModule.forRoot([]),
        StarRatingModule.forRoot(),
      ],
      providers: [
        provideToastr(),
        // The page reads the course id from the route; with no id it resolves
        // nothing and redirects, which is enough to instantiate the component.
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '' }) } },
        },
        { provide: MediaUrlFacade, useValue: mediaUrlApi },
      ],
    }).compileComponents();

    // The page reads the signed-in user's avatar when it is constructed.
    TestBed.inject(CommonService).loginedUserInfo = { profileImage: '' } as UserModel;

    // With no course id the page redirects to the course list; keep that out of the test.
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(CourseDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('mints a signed playback url for the selected video with the course id', () => {
    (
      component as unknown as {
        selectedCourseInfo: unknown;
      }
    ).selectedCourseInfo = {
      id: 'c1',
      chapterDetails: [],
    };
    mediaUrlApi.getSignedUrl.mockClear();

    component.changeVideoUrl({ id: 'v1', fileURL: 'video-file/v.mp4', description: '' } as never);

    expect(mediaUrlApi.getSignedUrl).toHaveBeenCalledWith({
      fileUrl: 'video-file/v.mp4',
      courseId: 'c1',
    });
    expect(component.playbackUrl).toBe('signed://x');
  });

  it('re-mints only once on repeated playback errors', () => {
    (
      component as unknown as {
        selectedCourseInfo: unknown;
      }
    ).selectedCourseInfo = {
      id: 'c1',
      chapterDetails: [],
    };
    component.activeVideoInfo = { id: 'v1', fileURL: 'video-file/v.mp4' } as never;
    mediaUrlApi.getSignedUrl.mockClear();

    component.onPlaybackError();
    component.onPlaybackError();

    expect(mediaUrlApi.getSignedUrl).toHaveBeenCalledTimes(1);
  });

  it('switches tabs from the keyboard', () => {
    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('[role="tab"]')
    ) as HTMLElement[];
    const quizzes = tabs.find((tab) => tab.textContent?.trim() === 'Quizzes')!;
    expect(quizzes.tabIndex).toBe(0);

    quizzes.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(component.activeTab).toBe('quizzes');
  });
});
