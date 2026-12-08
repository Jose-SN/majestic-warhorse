import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnChanges,
  SimpleChanges,
  OnInit,
  OnDestroy,
  input,
  inject,
  viewChild,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';
import { IChapterInfo, ISaveCourse } from './model/chapter-info';
import { CourseUploadService } from './course-upload.service';
import { IMainCourseInfo } from './model/course-info';
import { Subject } from 'rxjs';
import { ICourseList } from '../courses/modal/course-list';
import { IAttachmentObjectInfo, IFileObjectInfo } from './model/file-object-info';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { COMPONENT_NAME } from 'src/app/constants/popup-constants';
import { ProgressBarComponent } from 'src/app/shared/progress-bar/progress-bar.component';
import { VideoPlayerComponent } from 'src/app/components/video-player/video-player.component';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { NgxSpinnerService } from 'ngx-spinner';
import { CategoryFacade } from 'src/app/store/category/category.facade';
import { ICategory } from 'src/app/services/api-service/category-api.service';

type RightPaneTab = 'preview' | 'recent';

@Component({
  selector: 'app-course-upload',
  imports: [FormsModule, ProgressBarComponent, VideoPlayerComponent],
  templateUrl: './course-upload.component.html',
  styleUrl: './course-upload.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseUploadComponent implements OnChanges, OnInit, OnDestroy {
  public mobMenu: boolean = false;
  private destroy$ = new Subject<void>();
  public mainCourseInfo: IMainCourseInfo;
  public courseChapterList: IChapterInfo[] = [];
  public lastUpdatedCourse: ICourseList[] = [];
  public rightPaneTab: RightPaneTab = 'preview';
  public coverImageUpload = { completedPercentage: '' };
  public isPublishing = false;
  public isDeleting = false;
  /** Flips true on the first publish attempt so required-field errors show even for untouched fields. */
  public submitAttempted = false;
  /** True when the form was rehydrated from a saved draft on load. */
  public draftRestored = false;
  private readonly DRAFT_KEY = 'course-upload-draft';
  readonly courseData = input<ICourseList | null>(null);
  readonly courseSaved = output<void>();

  private readonly categoryFacade = inject(CategoryFacade);
  /** Managed categories, offered as suggestions on the free-text category field. */
  readonly categoryOptions = toSignal(this.categoryFacade.categories$, {
    initialValue: [] as ICategory[],
  });

  constructor(
    private courseUploadService: CourseUploadService,
    private commonService: CommonService,
    private router: Router,
    private route: ActivatedRoute,
    private spinner: NgxSpinnerService,
    private cdr: ChangeDetectorRef
  ) {
    this.mainCourseInfo = { ...this.courseUploadService.MAIN_COURSE_INFO };
    this.addNewChapter();
  }

  get isEditMode(): boolean {
    return !!this.mainCourseInfo?.id;
  }

  async ngOnInit(): Promise<void> {
    this.categoryFacade.load();
    await this.fetchLastUpdatedCourses();
    await this.loadCourseFromRoute();
    this.restoreDraftIfPresent();
    this.cdr.markForCheck();
  }

  ngOnChanges(changes: SimpleChanges): void {
    const courseData = this.courseData();
    if (changes['courseData'] && courseData) {
      this.handleCourseEdit(courseData);
    }
  }

  readonly btnTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('btnTrigger');

  get teacherName(): string {
    const info = this.commonService.loginedUserInfo;
    const first = (info?.firstName || info?.first_name || '').trim();
    const last = (info?.lastName || info?.last_name || '').trim();
    return [first, last].filter(Boolean).join(' ') || info?.name || 'Teacher';
  }

  get teacherAvatar(): string {
    const raw =
      this.commonService.loginedUserInfo?.profileImage ||
      this.commonService.loginedUserInfo?.profile_image;
    return this.commonService.decodeUrl(raw ?? '') || 'assets/images/petaxai-learning-logo.svg';
  }

  get previewProgressPercent(): number {
    if (!this.courseChapterList.length) {
      return 0;
    }
    const withVideo = this.courseChapterList.filter((chapter) =>
      chapter.fileDetails?.some((file) => file.fileURL?.trim())
    ).length;
    return Math.round((withVideo / this.courseChapterList.length) * 100);
  }

  get previewCompletedChapters(): number {
    return this.courseChapterList.filter((chapter) =>
      chapter.fileDetails?.every((file) => file.fileURL?.trim())
    ).length;
  }

  setRightPaneTab(tab: RightPaneTab): void {
    this.rightPaneTab = tab;
  }

  navigateBack(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courses]);
  }

  openRecentCourse(course: ICourseList): void {
    this.handleCourseEdit(course);
    this.rightPaneTab = 'preview';
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courseUpload], {
      queryParams: { courseId: course.id },
      replaceUrl: true,
    });
  }

  triggerMenu() {
    this.btnTrigger().nativeElement.click();
    this.mobMenu = false;
  }

  mobileMenu() {
    this.mobMenu = !this.mobMenu;
  }

  addNewVideoList(chapter: IChapterInfo): void {
    if (!this.courseUploadService.validateChapterVideosBeforeAdd(chapter)) {
      return;
    }

    chapter.fileDetails = chapter.fileDetails.concat({
      ...this.courseUploadService.FILE_OBJECT_INFO,
    });
  }

  async addNewChapter(isCheckValidaation?: boolean) {
    let isValid: any = true;
    if (isCheckValidaation) {
      isValid = await this.courseUploadService.courseSaveValidation({
        mainCourseInfo: this.mainCourseInfo,
        chapterInfo: this.courseChapterList,
      });
    }
    if (isValid) {
      const newChapter = { ...this.courseUploadService.CHAPTER_INFO };
      newChapter.fileDetails = newChapter.fileDetails.concat({
        ...this.courseUploadService.FILE_OBJECT_INFO,
      });
      this.courseChapterList = this.courseChapterList.concat(newChapter);
    }
  }

  openFileUploadWindow(nativeElement: HTMLElement): void {
    nativeElement?.click();
  }

  removeVideo(chapter: IChapterInfo, index: number): void {
    if (chapter.fileDetails.length <= 1) {
      chapter.fileDetails[0] = { ...this.courseUploadService.FILE_OBJECT_INFO };
      return;
    }
    chapter.fileDetails.splice(index, 1);
  }

  getVideoDisplayName(item: IFileObjectInfo, index: number): string {
    if (item.name?.trim()) {
      return item.name;
    }
    if (item.fileURL?.trim()) {
      const parts = item.fileURL.split('/');
      return parts[parts.length - 1] || `Video ${(index + 1).toString().padStart(2, '0')}`;
    }
    return `Video ${(index + 1).toString().padStart(2, '0')}`;
  }

  getChapterPreviewMeta(chapter: IChapterInfo): string {
    const first = chapter.fileDetails[0];
    if (!first) {
      return 'Draft • No video uploaded';
    }
    if (first.name.trim()) {
      return first.name;
    }
    return first.fileURL.trim() ? 'Video lesson' : 'Draft • No video uploaded';
  }

  getVideoTypeLabel(item: IFileObjectInfo): string {
    if (item.name?.trim()) {
      return this.getFileTypeLabel(item.name);
    }
    const url = item.fileURL?.toLowerCase() || '';
    if (url.includes('vimeo.com')) {
      return 'Vimeo Video';
    }
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      return 'YouTube Video';
    }
    if (url.includes('zoom.us')) {
      return 'Zoom Link';
    }
    if (url.includes('loom.com')) {
      return 'Loom Video';
    }
    if (/^https?:\/\//.test(url) && !/\.(mp4|webm|ogg|ogv|mov|m4v|m3u8)(\?|$)/i.test(url)) {
      return 'External Link';
    }
    return item.fileURL?.trim() ? 'Video File' : 'Pending Upload';
  }

  async onFileSelected(
    event: Event,
    uploadType: string,
    mainIndex?: number,
    videoDetailsIndex?: number
  ): Promise<void> {
    const target = event.target as HTMLInputElement;
    const files = target.files as FileList;
    let uploadObjectItem: any = {};
    if (uploadType === 'COVER_IMAGE') {
      uploadObjectItem = this.coverImageUpload;
      uploadObjectItem.completedPercentage = '0';
    } else if (uploadType === 'VIDEO_FILE') {
      if ((mainIndex || mainIndex == 0) && this.courseChapterList[mainIndex]) {
        if (
          (videoDetailsIndex || videoDetailsIndex == 0) &&
          this.courseChapterList[mainIndex].fileDetails[videoDetailsIndex]
        ) {
          uploadObjectItem = this.courseChapterList[mainIndex].fileDetails[videoDetailsIndex];
          uploadObjectItem.completedPercentage = '0';
        }
      }
    }
    const fileUrl = await this.courseUploadService.onFileUpload(
      this.destroy$,
      files[0],
      uploadType,
      uploadObjectItem,
      () => this.cdr.markForCheck()
    );
    switch (uploadType) {
      case 'COVER_IMAGE':
        if (fileUrl) {
          this.mainCourseInfo.courseCoverImage = fileUrl;
        }
        this.coverImageUpload.completedPercentage = '';
        break;
      case 'ATTACHMENT':
        if ((mainIndex || mainIndex == 0) && this.courseChapterList[mainIndex]) {
          this.courseChapterList[mainIndex].attachments = this.courseChapterList[
            mainIndex
          ].attachments.concat({ fileURL: fileUrl, name: files[0].name });
        }
        break;
      case 'VIDEO_FILE':
        if ((mainIndex || mainIndex == 0) && this.courseChapterList[mainIndex]) {
          if (
            (videoDetailsIndex || videoDetailsIndex == 0) &&
            this.courseChapterList[mainIndex].fileDetails[videoDetailsIndex]
          ) {
            this.courseChapterList[mainIndex].fileDetails[videoDetailsIndex].fileURL = fileUrl;
            this.courseChapterList[mainIndex].fileDetails[videoDetailsIndex].name = files[0].name;
          }
        }
        break;
    }
    this.cdr.markForCheck();
  }

  async saveButtonClick(targetStatus?: 'draft' | 'published') {
    if (this.isPublishing || this.isDeleting) {
      return;
    }

    // Create mode: Publish sets 'published', Save as draft sets 'draft'.
    // Edit mode: no override, the course keeps its current lifecycle status.
    if (targetStatus) {
      this.mainCourseInfo.status = targetStatus;
    }

    this.submitAttempted = true;
    this.isPublishing = true;
    void this.spinner.show();

    try {
      const isCourseUploaded = await this.courseUploadService.saveCourseDetails(
        {
          mainCourseInfo: this.mainCourseInfo,
          chapterInfo: this.courseChapterList,
        },
        this.destroy$
      );

      if (isCourseUploaded) {
        this.clearPage();
        this.courseSaved.emit();
        void this.router.navigate([DASHBOARD_NAV_ROUTES.courses]);
      }
    } finally {
      this.isPublishing = false;
      this.cdr.markForCheck();
      void this.spinner.hide();
    }
  }

  async deleteCourseClick(): Promise<void> {
    if (!this.isEditMode || this.isDeleting || this.isPublishing) {
      return;
    }

    const title = this.mainCourseInfo.courseTitle?.trim() || 'this course';
    const confirmed = await this.commonService.openConfirm({
      title: 'Delete course',
      message: `Delete “${title}”? This permanently removes the course and cannot be undone.`,
      confirmLabel: 'Delete course',
      cancelLabel: 'Cancel',
      danger: true,
    });
    if (!confirmed || !this.mainCourseInfo.id) {
      return;
    }

    this.isDeleting = true;
    void this.spinner.show();

    try {
      const deleted = await this.courseUploadService.deleteCourse(
        this.mainCourseInfo.id,
        this.destroy$
      );
      if (deleted) {
        this.clearPage();
        this.courseSaved.emit();
        void this.router.navigate([DASHBOARD_NAV_ROUTES.courses]);
      }
    } finally {
      this.isDeleting = false;
      this.cdr.markForCheck();
      void this.spinner.hide();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async fetchLastUpdatedCourses() {
    this.lastUpdatedCourse = await this.courseUploadService.fetchUploadedCourses();
    this.cdr.markForCheck();
  }

  private async loadCourseFromRoute(): Promise<void> {
    const courseId = this.route.snapshot.queryParamMap.get('courseId');
    if (!courseId || this.courseData()) {
      return;
    }

    const course = this.lastUpdatedCourse.find((item) => item.id === courseId);
    if (course) {
      this.handleCourseEdit(course);
    }
  }

  handleCourseEdit(courseInfo: ICourseList) {
    this.mainCourseInfo = {
      id: courseInfo.id,
      courseCoverImage: courseInfo.courseCoverImage,
      courseTitle: courseInfo.courseTitle,
      courseDescription: courseInfo.courseDescription,
      access: courseInfo.access === 'private' ? 'private' : 'public',
      status: courseInfo.status ?? 'draft',
      learningObjectives: courseInfo.learningObjectives ?? '',
      category: courseInfo.category ?? '',
      priceModel: courseInfo.priceModel === 'paid' ? 'paid' : 'free',
      priceAmount: courseInfo.priceAmount ?? 0,
      priceCurrency: courseInfo.priceCurrency ?? 'USD',
      prerequisiteIds: Array.isArray(courseInfo.prerequisiteIds)
        ? [...courseInfo.prerequisiteIds]
        : [],
      completionMinPercent:
        courseInfo.completionMinPercent != null ? courseInfo.completionMinPercent : 100,
      completionRequiresAssessment: courseInfo.completionRequiresAssessment ?? false,
    };
    this.courseChapterList = structuredClone(courseInfo.chapterDetails as IChapterInfo[]);
    // Backend sends the resolved module title as `module`; the editor edits `moduleTitle`.
    this.courseChapterList.forEach((chapter) => {
      const resolved = (chapter as unknown as { module?: string | null }).module;
      chapter.moduleTitle = resolved ?? '';
    });
    this.cdr.markForCheck();
  }

  /** Publish / unpublish / archive the currently edited course. */
  async changeLifecycle(status: 'draft' | 'published' | 'archived'): Promise<void> {
    if (!this.mainCourseInfo.id || this.isPublishing || this.isDeleting) {
      return;
    }
    this.isPublishing = true;
    void this.spinner.show();
    try {
      const ok = await this.courseUploadService.setCourseLifecycle(
        this.mainCourseInfo.id,
        status,
        this.destroy$
      );
      if (ok) {
        this.mainCourseInfo.status = status;
        this.courseSaved.emit();
      }
    } finally {
      this.isPublishing = false;
      this.cdr.markForCheck();
      void this.spinner.hide();
    }
  }

  /** Distinct module names currently entered, for the editor's autocomplete. */
  get existingModuleTitles(): string[] {
    const titles = this.courseChapterList
      .map((chapter) => chapter.moduleTitle?.trim())
      .filter((title): title is string => !!title);
    return [...new Set(titles)];
  }

  /** Other saved courses that can be set as prerequisites (excludes the one being edited). */
  get prerequisiteOptions(): ICourseList[] {
    return this.lastUpdatedCourse.filter((course) => course.id !== this.mainCourseInfo.id);
  }

  isPrerequisiteSelected(courseId: string): boolean {
    return (this.mainCourseInfo.prerequisiteIds ?? []).includes(courseId);
  }

  togglePrerequisite(courseId: string, checked: boolean): void {
    const current = this.mainCourseInfo.prerequisiteIds ?? [];
    this.mainCourseInfo.prerequisiteIds = checked
      ? [...new Set([...current, courseId])]
      : current.filter((id) => id !== courseId);
  }

  /** Clears price amount when switching back to a free course. */
  onPriceModelChange(model: 'free' | 'paid'): void {
    this.mainCourseInfo.priceModel = model;
    if (model === 'free') {
      this.mainCourseInfo.priceAmount = 0;
    }
  }

  previewAttachment(attachment: IAttachmentObjectInfo): void {
    this.commonService.openPopupModel({
      data: attachment,
      title: attachment.name,
      fileType: 'ATTACHMENT',
      url: attachment.fileURL,
      componentName: COMPONENT_NAME.FILE_VIEWER,
    });
  }

  removeAttachment(chapter: IChapterInfo, index: number): void {
    chapter.attachments.splice(index, 1);
  }

  getFileTypeLabel(fileName: string): string {
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    const labels: Record<string, string> = {
      pdf: 'PDF Document',
      doc: 'Word Document',
      docx: 'Word Document',
      png: 'Image File',
      jpg: 'Image File',
      jpeg: 'Image File',
      gif: 'Image File',
      webp: 'Image File',
      mp4: 'Video File',
      mov: 'Video File',
      sh: 'Script',
      zip: 'Archive',
      txt: 'Text File',
    };
    return labels[ext] || `${ext.toUpperCase()} File`;
  }

  getFileIcon(fileName: string): string {
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    if (['pdf', 'doc', 'docx', 'txt'].includes(ext)) {
      return 'description';
    }
    if (['sh', 'bash', 'js', 'ts', 'py'].includes(ext)) {
      return 'code';
    }
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
      return 'image';
    }
    if (['mp4', 'mov', 'avi'].includes(ext)) {
      return 'movie';
    }
    return 'draft';
  }

  getFileIconKind(fileName: string): string {
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    if (['pdf', 'doc', 'docx', 'txt'].includes(ext)) {
      return 'doc';
    }
    if (['sh', 'bash', 'js', 'ts', 'py'].includes(ext)) {
      return 'script';
    }
    return 'default';
  }

  clearPage() {
    this.courseChapterList = [];
    this.addNewChapter();
    this.mainCourseInfo = { ...this.courseUploadService.MAIN_COURSE_INFO };
    this.coverImageUpload.completedPercentage = '';
    this.submitAttempted = false;
    this.draftRestored = false;
    this.clearDraft();
    this.fetchLastUpdatedCourses();
  }

  /** Persist the in-progress course so work survives navigation. Create mode only. */
  saveDraft(): void {
    if (this.isEditMode) {
      return;
    }
    try {
      localStorage.setItem(
        this.DRAFT_KEY,
        JSON.stringify({
          mainCourseInfo: this.mainCourseInfo,
          chapterInfo: this.courseChapterList,
        })
      );
      this.draftRestored = false;
      this.commonService.openToaster({
        message: 'Draft saved',
        messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
      });
    } catch {
      this.commonService.openToaster({
        message: 'Could not save draft',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    }
  }

  /** Discard the saved draft and reset the editor to a blank course. */
  discardDraft(): void {
    this.clearPage();
    this.commonService.openToaster({
      message: 'Draft discarded',
      messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
    });
  }

  private clearDraft(): void {
    try {
      localStorage.removeItem(this.DRAFT_KEY);
    } catch {
      /* ignore storage errors */
    }
  }

  /** Rehydrate a saved draft on load, but only for a fresh create (not edit, not an input-provided course). */
  private restoreDraftIfPresent(): void {
    if (this.isEditMode || this.courseData()) {
      return;
    }
    const draft = this.readDraft();
    if (!draft) {
      return;
    }
    this.mainCourseInfo = { ...this.courseUploadService.MAIN_COURSE_INFO, ...draft.mainCourseInfo };
    if (draft.chapterInfo.length) {
      this.courseChapterList = draft.chapterInfo;
    }
    this.draftRestored = true;
  }

  /** Read and shape-validate the stored draft; untrusted localStorage, so normalize defensively. */
  private readDraft(): ISaveCourse | null {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(this.DRAFT_KEY);
    } catch {
      return null;
    }
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw);
      const main = parsed?.mainCourseInfo;
      const chapters = parsed?.chapterInfo;
      if (!main || typeof main !== 'object' || !Array.isArray(chapters)) {
        return null;
      }
      const mainCourseInfo: IMainCourseInfo = {
        id: typeof main.id === 'string' ? main.id : undefined,
        courseCoverImage: typeof main.courseCoverImage === 'string' ? main.courseCoverImage : '',
        courseTitle: typeof main.courseTitle === 'string' ? main.courseTitle : '',
        courseDescription:
          typeof main.courseDescription === 'string' ? main.courseDescription : '',
        access: main.access === 'private' ? 'private' : 'public',
        status:
          main.status === 'published' || main.status === 'archived' ? main.status : 'draft',
        learningObjectives:
          typeof main.learningObjectives === 'string' ? main.learningObjectives : '',
        category: typeof main.category === 'string' ? main.category : '',
        priceModel: main.priceModel === 'paid' ? 'paid' : 'free',
        priceAmount: typeof main.priceAmount === 'number' ? main.priceAmount : 0,
        priceCurrency: typeof main.priceCurrency === 'string' ? main.priceCurrency : 'USD',
        prerequisiteIds: Array.isArray(main.prerequisiteIds)
          ? main.prerequisiteIds.filter((id: unknown): id is string => typeof id === 'string')
          : [],
        completionMinPercent:
          typeof main.completionMinPercent === 'number' ? main.completionMinPercent : 100,
        completionRequiresAssessment: main.completionRequiresAssessment === true,
      };
      const chapterInfo: IChapterInfo[] = chapters.map((chapter: any) => ({
        chapterTitle: typeof chapter?.chapterTitle === 'string' ? chapter.chapterTitle : '',
        chapterDescription:
          typeof chapter?.chapterDescription === 'string' ? chapter.chapterDescription : '',
        moduleTitle: typeof chapter?.moduleTitle === 'string' ? chapter.moduleTitle : '',
        attachments: Array.isArray(chapter?.attachments) ? chapter.attachments : [],
        fileDetails:
          Array.isArray(chapter?.fileDetails) && chapter.fileDetails.length
            ? chapter.fileDetails
            : [{ ...this.courseUploadService.FILE_OBJECT_INFO }],
      }));
      return { mainCourseInfo, chapterInfo };
    } catch {
      return null;
    }
  }

  isFormValid(): boolean {
    if (!this.mainCourseInfo.courseTitle || !this.mainCourseInfo.courseTitle.trim()) {
      return false;
    }
    if (!this.mainCourseInfo.courseDescription || !this.mainCourseInfo.courseDescription.trim()) {
      return false;
    }
    if (!this.mainCourseInfo.courseCoverImage || !this.mainCourseInfo.courseCoverImage.trim()) {
      return false;
    }

    if (!this.courseChapterList || this.courseChapterList.length === 0) {
      return false;
    }

    for (const chapter of this.courseChapterList) {
      if (!chapter.chapterTitle || !chapter.chapterTitle.trim()) {
        return false;
      }
      if (!chapter.fileDetails || chapter.fileDetails.length === 0) {
        return false;
      }
      for (const video of chapter.fileDetails) {
        if (!video.fileURL || !video.fileURL.trim()) {
          return false;
        }
      }
    }

    return true;
  }
}
