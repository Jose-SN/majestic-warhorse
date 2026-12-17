import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { of } from 'rxjs';

import { CourseUploadComponent } from './course-upload.component';
import { CourseUploadService } from './course-upload.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { DialogService } from '@web-app/shared/services/dialog.service';
import { CategoryFacade } from '@shared-services/store/category/category.facade';
import { IChapterInfo } from './model/chapter-info';

describe('CourseUploadComponent', () => {
  let component: CourseUploadComponent;
  let fixture: ComponentFixture<CourseUploadComponent>;
  let el: HTMLElement;

  const uploadService = {
    FILE_OBJECT_INFO: { fileURL: '', name: '', description: '', completedPercentage: '' },
    MAIN_COURSE_INFO: {
      courseCoverImage: '',
      courseTitle: '',
      courseDescription: '',
      access: 'public',
      status: 'draft',
      learningObjectives: '',
      category: '',
      priceModel: 'free',
      priceAmount: 0,
      priceCurrency: 'USD',
      prerequisiteIds: [],
      completionMinPercent: 100,
      completionRequiresAssessment: false,
    },
    CHAPTER_INFO: {
      attachments: [],
      chapterTitle: '',
      chapterDescription: '',
      moduleTitle: '',
      fileDetails: [],
    },
    fetchUploadedCourses: () => Promise.resolve([]),
    courseSaveValidation: () => Promise.resolve(true),
    validateChapterVideosBeforeAdd: () => true,
  };

  const chapter = (
    title: string,
    moduleTitle = '',
    videoUrl = '',
    attachments = 0
  ): IChapterInfo => ({
    chapterTitle: title,
    chapterDescription: '',
    moduleTitle,
    attachments: Array.from({ length: attachments }, (_, i) => ({
      fileURL: `f${i}`,
      name: `f${i}.docx`,
    })),
    fileDetails: [{ fileURL: videoUrl, name: '', description: '', completedPercentage: '' }],
  });

  const query = (selector: string) => el.querySelector(selector) as HTMLElement | null;
  const buttonByText = (text: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim().includes(text)) as
      | HTMLButtonElement
      | undefined;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourseUploadComponent],
      providers: [
        provideRouter([]),
        { provide: CourseUploadService, useValue: uploadService },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { firstName: 'Ada', lastName: 'Lovelace' },
            decodeUrl: (url: string) => url,
            openToaster: () => undefined,
          },
        },
        {
          provide: DialogService,
          useValue: { openConfirm: () => Promise.resolve(false), openPopupModel: () => undefined },
        },
        { provide: NgxSpinnerService, useValue: { show: () => undefined, hide: () => undefined } },
        { provide: CategoryFacade, useValue: { categories$: of([]), load: () => undefined } },
      ],
    }).compileComponents();

    localStorage.removeItem('course-upload-draft');
    fixture = TestBed.createComponent(CourseUploadComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const render = () => {
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
  };

  it('lays out outline, editor and settings panes', () => {
    expect(query('[aria-label="Course outline"]')).toBeTruthy();
    expect(query('[aria-label="Course settings"]')).toBeTruthy();
    expect(query('#course-title'), 'starts on course details').toBeTruthy();
  });

  it('opens a chapter editor when a chapter is picked in the outline', async () => {
    component.courseChapterList = [chapter('Introduction'), chapter('Reflection')];
    render();

    buttonByText('Reflection')!.click();
    render();
    await fixture.whenStable();

    expect(component.selection).toBe(1);
    expect(el.textContent).toContain('Editing chapter 02');
    expect((query('#chapter-title-1') as HTMLInputElement).value).toBe('Reflection');
    expect(query('#course-title')).toBeNull();
  });

  it('groups consecutive chapters under their module in the outline', () => {
    component.courseChapterList = [
      chapter('A', 'Foundations'),
      chapter('B', 'Foundations'),
      chapter('C', 'Practice'),
    ];

    const groups = component.outlineGroups;
    expect(groups.map((g) => g.title)).toEqual(['Foundations', 'Practice']);
    expect(groups[0].items.map((i) => i.index)).toEqual([0, 1]);
    expect(component.studioSummary).toBe('2 modules · 3 chapters');
  });

  it('describes each chapter in the outline', () => {
    expect(component.chapterOutlineMeta(chapter('A'))).toBe('Draft · No video');
    expect(component.chapterOutlineMeta(chapter('A', '', 'https://youtu.be/x', 1))).toBe(
      'Video + 1 file'
    );
  });

  it('selects a new chapter in the same module when one is added', async () => {
    component.courseChapterList = [chapter('Intro', 'Foundations', 'https://youtu.be/x')];

    await component.addNewChapter(true);

    expect(component.courseChapterList.length).toBe(2);
    expect(component.selection).toBe(1);
    expect(component.courseChapterList[1].moduleTitle).toBe('Foundations');
  });

  it('adds a module as a new chapter with its own module title', async () => {
    component.courseChapterList = [chapter('Intro', 'Foundations', 'https://youtu.be/x')];

    await component.addModule();

    expect(component.courseChapterList[1].moduleTitle).toBe('Module 2');
    expect(component.selection).toBe(1);
  });

  it('keeps the selection valid after deleting a chapter', () => {
    component.courseChapterList = [chapter('A'), chapter('B'), chapter('C')];
    component.selectChapter(2);

    component.deleteChapter(2);
    expect(component.selection).toBe(1);

    component.deleteChapter(0);
    expect(component.selection).toBe(0);
    expect(component.courseChapterList.map((c) => c.chapterTitle)).toEqual(['B']);
  });

  it('switches visibility with the segmented control', () => {
    const privateBtn = buttonByText('Private')!;
    privateBtn.click();
    render();

    expect(component.mainCourseInfo.access).toBe('private');
    expect(privateBtn.getAttribute('aria-pressed')).toBe('true');
    expect(buttonByText('Public')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the student view when preview is toggled', () => {
    const toggle = buttonByText('Preview student view')!;
    toggle.click();
    render();

    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(el.textContent).toContain('Student view');
    expect(query('#course-title')).toBeNull();
  });
});
