import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  Input,
  ChangeDetectorRef,
  viewChild, OnDestroy,
} from '@angular/core';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ChapterDetail, CreatedBy, FileDetail, ICourseList } from '../courses/modal/course-list';
import { CoursesService } from '../courses/courses.service';
import { VideoPlayerComponent } from 'src/app/components/video-player/video-player.component';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { FileDownloadService } from 'src/app/shared/services/file-download.service';
import { MediaUrlApiService } from 'src/app/services/api-service/media-url-api.service';
import { CourseDetailsService } from './course-details.service';
import { ClickEvent, StarRatingModule } from 'angular-star-rating';
import { Subject, takeUntil } from 'rxjs';
import { ICourseStatus } from './model/course-status';
import { IAttachmentObjectInfo } from '../course-upload/model/file-object-info';
import { COMPONENT_NAME } from 'src/app/constants/popup-constants';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { VideoDurationService } from 'src/app/shared/services/video-duration.service';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { QuestionnaireComponent } from '../questionnaire/questionnaire.component';
import { AssessmentAnswersComponent } from 'src/app/components/assessment-answers/assessment-answers.component';
import { StudentAssessmentComponent } from 'src/app/components/student-assessment/student-assessment.component';
import { AssessmentsComponent } from 'src/app/components/assessments/assessments.component';
import { FavoritesFacade } from 'src/app/store/favorites/favorites.facade';
import { EnrollmentFacade } from 'src/app/store/enrollment/enrollment.facade';
import { IEnrollmentAccess } from 'src/app/services/api-service/enrollment-api.service';
import { CheckoutDialogComponent } from 'src/app/components/checkout-dialog/checkout-dialog.component';
import { CourseBulkEnrollDrawerComponent } from 'src/app/components/course-bulk-enroll-drawer/course-bulk-enroll-drawer.component';
import { CourseLiveClassesComponent } from 'src/app/components/course-live-classes/course-live-classes.component';
import {
  AiLessonOption,
  AiStudyPanelComponent,
} from 'src/app/components/ai-study-panel/ai-study-panel.component';
import { NotesFacade } from 'src/app/store/notes/notes.facade';
import { ILessonNote } from 'src/app/services/api-service/notes-api.service';
import { AnnouncementsFacade } from 'src/app/store/announcements/announcements.facade';
import { IAnnouncement } from 'src/app/services/api-service/announcements-api.service';
import { CertificatesFacade } from 'src/app/store/certificates/certificates.facade';
import { ICertificateEligibility } from 'src/app/services/api-service/certificates-api.service';
import { printCertificate as openCertificatePrint } from 'src/app/shared/certificates/print-certificate';
import {
  COURSE_DETAILS_DEMO,
  ChapterMaterialsGroup,
  CourseMaterialItem,
} from './data/course-details-demo.data';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import { UserModel } from '../login-page/model/user-model';
import { Organization } from 'src/app/models/organization.model';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { DiscussionsFacade } from 'src/app/store/discussions/discussions.facade';
import { CourseDiscussionItem, CourseDiscussionRecord } from './model/course-discussion.model';
import { mapOrganizationToUserShape } from 'src/app/shared/utils/user-mapper.util';
import { firstValueFrom } from 'rxjs';
import { BrandingService } from 'src/app/core/branding/branding.service';

@Component({
  selector: 'app-course-detils',
  imports: [
    FormsModule,
    CommonModule,
    VideoPlayerComponent,
    StarRatingModule,
    QuestionnaireComponent,
    AssessmentAnswersComponent,
    StudentAssessmentComponent,
    AssessmentsComponent,
    CheckoutDialogComponent,
    CourseLiveClassesComponent,
    CourseBulkEnrollDrawerComponent,
    AiStudyPanelComponent,
  ],
  templateUrl: './course-details.component.html',
  styleUrl: './course-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseDetailsComponent implements OnDestroy, OnInit {
  public mobMenu: boolean = false;
  public profileUrl: string = '';
  public videoRating: number = 0;
  public courseRating: number = 0;
  public ratingSaving = false;
  public videoDuration: string = '';
  public loginedUserRole: string = '';
  private destroy$ = new Subject<void>();
  public activeVideoDescription: string = '';
  public activeVideoInfo: FileDetail = {} as FileDetail;
  /** Access-checked URL for the active video; minted from activeVideoInfo.fileURL. */
  public playbackUrl: string = '';
  /** Guards the single re-mint attempt after a playback error (expired URL). */
  private remintAttempted = false;
  public activeChapter: ChapterDetail = {} as ChapterDetail;
  private courseStatusInfo: ICourseStatus = {} as ICourseStatus;
  private courseRatingStatusInfo: ICourseStatus = {} as ICourseStatus;
  private videoStatusInfo: ICourseStatus = {} as ICourseStatus;
  public selectedAttachmentList: any = [];
  public showQuestionAnswer: boolean = false;
  public activeTab: string = 'course';
  public canAccessAnswers: boolean = false;
  /** Lesson choices for the AI study panel, built when that tab opens. */
  public aiLessons: AiLessonOption[] = [];
  public isCourseFavorited: boolean = false;
  private favoriteId: string | null = null;
  /** Enrolment + computed access for the current user on this course (students). */
  public access: IEnrollmentAccess | null = null;
  public enrolling = false;
  public showBulkEnroll = false;
  /** Whether the demo checkout overlay is open for a paid course. */
  public checkoutOpen = false;
  /** Notes + bookmarks for this course (all lessons), from the notes slice. */
  private allNotes: ILessonNote[] = [];
  public newNoteText = '';
  public newBookmarkLabel = '';
  /** Course announcements, newest first (from the announcements slice). */
  public announcements: IAnnouncement[] = [];
  public newAnnouncementTitle = '';
  public newAnnouncementBody = '';
  /** Certificate completion status for the current student on this course. */
  public certificateEligibility: ICertificateEligibility | null = null;
  public claimingCertificate = false;
  public isOrganization: boolean = false;
  public teacherDetails: UserModel | null = null;
  public discussions: CourseDiscussionItem[] = [];
  public discussionsLoading = false;
  public newCommentText = '';
  public submittingComment = false;
  private organizationsList: Organization[] = [];
  private authorDirectoryLoaded = false;
  private expandedChapterIds = new Set<string>();
  readonly demo = COURSE_DETAILS_DEMO;
  readonly ringCircumference = 2 * Math.PI * 15;
  brandLogo = 'assets/images/petaxai-learning-logo.svg';
  @Input() selectedCourseInfo: ICourseList = {} as ICourseList;
  readonly btnTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('btnTrigger');
  readonly videoPlayerComponent = viewChild.required(VideoPlayerComponent);
  constructor(
    private session: SessionFacade,
    private logoutService: LogoutService,
    public commonService: CommonService,
    private fileDownloadService: FileDownloadService,
    private mediaUrlApi: MediaUrlApiService,
    private courseDetailsService: CourseDetailsService,
    private videoDurationService: VideoDurationService,
    private router: Router,
    private route: ActivatedRoute,
    private coursesService: CoursesService,
    private favoritesApiService: FavoritesFacade,
    private enrollmentFacade: EnrollmentFacade,
    private notesFacade: NotesFacade,
    private announcementsFacade: AnnouncementsFacade,
    private certificatesFacade: CertificatesFacade,
    private courseDiscussionsApi: DiscussionsFacade,
    private iam: IamFacade,
    public demoModeService: DemoModeService,
    private cdr: ChangeDetectorRef,
    private brandingService: BrandingService
  ) {
    this.profileUrl = this.commonService.decodeUrl(
      (this.commonService.loginedUserInfo.profileImage ||
        this.commonService.loginedUserInfo.profile_image) ??
        ''
    );
  }
  async ngOnInit(): Promise<void> {
    this.brandLogo = this.brandingService.displayLogoUrl();
    this.brandingService.branding$.pipe(takeUntil(this.destroy$)).subscribe((branding) => {
      this.brandLogo = this.brandingService.displayLogoUrl(branding);
      this.cdr.markForCheck();
    });
    // Resolve the course for this page. The id in the URL is the source of
    // truth, so the page survives a refresh or a shared deep link. When a list
    // click handed the course over in router state, use it directly and skip the
    // fetch; otherwise load it by id.
    const courseId = this.route.snapshot.paramMap.get('id') || '';
    const stateCourse =
      (this.router.getCurrentNavigation()?.extras?.state ?? history.state)?.['selectedCourse'] as
        | ICourseList
        | undefined;

    if (stateCourse?.id && stateCourse.id === courseId) {
      this.selectedCourseInfo = stateCourse;
    } else if (courseId) {
      const loaded = await this.coursesService.getCourseById(courseId);
      if (loaded) {
        this.selectedCourseInfo = loaded;
      }
    }

    // If the course could not be resolved, redirect back to courses
    if (!this.selectedCourseInfo || !this.selectedCourseInfo.id) {
      this.router.navigate([DASHBOARD_NAV_ROUTES.courses]);
      return;
    }

    this.demoModeService.demoMode$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.cdr.markForCheck());

    this.setDefaultVideo();
    this.loginedUserRole = this.commonService?.loginedUserInfo?.role ?? '';
    this.isOrganization = this.session.loginType() === 'organization';
    this.canAccessAnswers = this.commonService.adminRoleType.includes(this.loginedUserRole);
    // Deep link (e.g. from the Assessments page): only tabs every visitor may open.
    const requestedTab = this.route.snapshot.queryParamMap.get('tab') ?? '';
    if (['course', 'quizzes', 'ai'].includes(requestedTab) || (requestedTab === 'answers' && this.canAccessAnswers)) {
      this.setActiveTab(requestedTab);
    }
    await this.courseDetailsService.getCourseStatusList({
      course_id: this.selectedCourseInfo.id,
      organization_id:
        this.session.organizationId() ||
        this.commonService.loginedUserInfo?.organization_id ||
        undefined,
    });
    this.checkActiveVideoStatus();
    this.checkCourseRatingStatus();
    this.cdr.markForCheck();
    this.courseDetailsService
      .getReconfigurationHandler()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.checkActiveVideoStatus();
        this.checkCourseRatingStatus();
        this.cdr.markForCheck();
      });
    this.selectedAttachmentList = this.selectedCourseInfo.chapterDetails
      ?.map((chapter) => chapter.attachments)
      ?.flat();
    this.selectedCourseInfo?.chapterDetails?.forEach((chapterDetails) => {
      chapterDetails?.fileDetails?.forEach(async (fileDetails) => {
        const time = await this.videoDurationService.getVideoDuration(fileDetails.fileURL);
        fileDetails.videoDuration = this.commonService.formatTime(time);
        this.cdr.markForCheck();
      });
    });
    // this.checkAssesmentView();
    this.checkFavoriteStatus();
    this.refreshAccess();
    this.loadNotes();
    this.loadAnnouncements();
    this.refreshCertificate();
    await this.ensureAuthorDirectory();
    await this.loadTeacherDetails();
    await this.loadDiscussions();
    this.cdr.markForCheck();
  }

  private async ensureAuthorDirectory(): Promise<void> {
    if (this.authorDirectoryLoaded) {
      return;
    }

    const tasks: Promise<void>[] = [];

    if (!this.commonService.allUsersList?.length) {
      tasks.push(
        this.iam
          .loadUsers()
          .then((users) => {
            this.commonService.allUsersList = users ?? [];
          })
          .catch(() => {
            this.commonService.allUsersList = this.commonService.allUsersList ?? [];
          })
      );
    }

    tasks.push(
      firstValueFrom(this.iam.loadOrganizations())
        .then((organizations) => {
          this.organizationsList = organizations ?? [];
        })
        .catch(() => {
          this.organizationsList = [];
        })
    );

    await Promise.all(tasks);
    this.authorDirectoryLoaded = true;
  }

  private async loadDiscussions(): Promise<void> {
    const courseId = this.selectedCourseInfo?.id;
    if (!courseId) {
      return;
    }

    this.discussionsLoading = true;
    this.cdr.markForCheck();
    try {
      const organizationId =
        this.session.organizationId() ||
        this.commonService.loginedUserInfo?.organization_id ||
        undefined;

      const records = await firstValueFrom(
        this.courseDiscussionsApi
          .getDiscussions({
            course_id: courseId,
            organization_id: organizationId,
          })
          .pipe(takeUntil(this.destroy$))
      );

      this.discussions = records
        .slice()
        .sort((a, b) => {
          const aTime = new Date(a.created_at ?? 0).getTime();
          const bTime = new Date(b.created_at ?? 0).getTime();
          return bTime - aTime;
        })
        .map((record) => this.mapDiscussionRecord(record));
    } catch {
      this.discussions = [];
    } finally {
      this.discussionsLoading = false;
      this.cdr.markForCheck();
    }
  }

  submitComment(): void {
    const comment = this.newCommentText.trim();
    const courseId = this.selectedCourseInfo?.id;
    const createdBy = this.commonService.loginedUserInfo?.id;

    if (!comment || !courseId || !createdBy || this.submittingComment) {
      return;
    }

    this.submittingComment = true;
    const organizationId =
      this.session.organizationId() ||
      this.commonService.loginedUserInfo?.organization_id ||
      undefined;

    this.courseDiscussionsApi
      .saveDiscussion({
        course_id: courseId,
        chapter_id: this.activeChapter?.id,
        organization_id: organizationId,
        comment,
        created_by: createdBy,
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (saved) => {
          this.submittingComment = false;
          this.newCommentText = '';
          if (saved) {
            this.discussions = [this.mapDiscussionRecord(saved), ...this.discussions];
          } else {
            void this.loadDiscussions();
          }
          this.cdr.markForCheck();
        },
        error: () => {
          this.submittingComment = false;
          this.cdr.markForCheck();
          this.commonService.openToaster({
            message: 'Unable to post comment. Discussions API may not be available yet.',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  onCommentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submitComment();
    }
  }

  private mapDiscussionRecord(record: CourseDiscussionRecord): CourseDiscussionItem {
    const chapterMeta = this.resolveChapterMeta(record.chapter_id ?? undefined);
    const author = this.resolveAuthorFromId(record.created_by);

    return {
      id: record.id,
      author: author.name,
      avatarUrl: author.avatarUrl,
      chapterLabel: chapterMeta.label,
      chapterTitle: chapterMeta.title,
      comment: record.comment,
      timeAgo: this.formatTimeAgo(record.created_at),
    };
  }

  private resolveAuthorFromId(userId: string): { name: string; avatarUrl?: string } {
    if (!userId) {
      return { name: 'Anonymous' };
    }

    const user = this.commonService.allUsersList?.find((item) => item.id === userId);
    if (user) {
      return {
        name: this.resolveAuthorName(user),
        avatarUrl: user.profile_image || user.profileImage,
      };
    }

    const organization = this.organizationsList.find((item) => item.id === userId);
    if (organization) {
      return {
        name: organization.name?.trim() || organization.contact?.email || 'Organization',
        avatarUrl: organization.profile_image,
      };
    }

    return { name: 'Member' };
  }

  private resolveAuthorName(user: UserModel): string {
    const first = (user.first_name ?? user.firstName ?? '').trim();
    const last = (user.last_name ?? user.lastName ?? '').trim();
    const fullName = `${first} ${last}`.trim();
    return fullName || user.name?.trim() || user.contact?.email || user.email || 'Member';
  }

  private resolveChapterMeta(chapterId?: string): { label: string; title: string } {
    const courseTitle = this.selectedCourseInfo?.courseTitle || 'Course';
    if (!chapterId) {
      return { label: 'Course', title: courseTitle };
    }

    const chapters = this.selectedCourseInfo?.chapterDetails ?? [];
    const index = chapters.findIndex((chapter) => chapter.id === chapterId);
    const chapter = chapters[index];
    if (!chapter) {
      return { label: 'Course', title: courseTitle };
    }

    const title = chapter.chapterTitle?.trim() || `Lesson ${index + 1}`;
    return { label: `Chapter ${index + 1}`, title };
  }

  private formatTimeAgo(isoDate?: string): string {
    if (!isoDate) {
      return 'Just now';
    }

    const then = new Date(isoDate).getTime();
    if (Number.isNaN(then)) {
      return 'Recently';
    }

    const diffMs = Date.now() - then;
    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;

    return new Date(isoDate).toLocaleDateString();
  }

  discussionInitials(author: string): string {
    return (author.trim().charAt(0) || '?').toUpperCase();
  }

  private resolveCreatorId(): string | null {
    const creator = this.selectedCourseInfo?.createdBy as CreatedBy | string | undefined;
    if (!creator) {
      return null;
    }
    if (typeof creator === 'string') {
      return creator.trim() || null;
    }
    return creator.id?.trim() || null;
  }

  private mapUserToTeacher(user: UserModel | CreatedBy): UserModel {
    return {
      id: user.id,
      first_name: user.first_name ?? user.firstName ?? '',
      last_name: user.last_name ?? user.lastName,
      firstName: user.firstName ?? user.first_name,
      lastName: user.lastName ?? user.last_name,
      profile_image: user.profile_image ?? user.profileImage,
      profileImage: user.profileImage ?? user.profile_image,
      contact: user.contact,
      role: user.role,
      email: user.email ?? user.contact?.email,
      about: (user as UserModel).about,
    };
  }

  private async loadTeacherDetails(): Promise<void> {
    const creatorId = this.resolveCreatorId();
    const embeddedCreator = this.courseCreator;

    if (embeddedCreator?.first_name || embeddedCreator?.firstName) {
      this.teacherDetails = this.mapUserToTeacher(embeddedCreator);
    }

    if (!creatorId) {
      return;
    }

    const cachedUser = this.commonService.allUsersList?.find((user) => user.id === creatorId);
    if (cachedUser) {
      this.teacherDetails = this.mapUserToTeacher(cachedUser);
      return;
    }

    const cachedOrganization = this.organizationsList.find((org) => org.id === creatorId);
    if (cachedOrganization) {
      this.teacherDetails = this.mapUserToTeacher(mapOrganizationToUserShape(cachedOrganization));
      return;
    }

    const fetchedUser = await this.iam.loadUserById(creatorId);
    if (fetchedUser) {
      this.teacherDetails = this.mapUserToTeacher(fetchedUser);
      this.cdr.markForCheck();
    }
  }

  checkFavoriteStatus(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId) return;

    this.favoritesApiService
      .getFavorites(userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const data = res?.data ?? res;
          const favorites = Array.isArray(data) ? data : [];
          const fav = favorites.find((f: any) => (f.courseId ?? f.course_id) === courseId);
          this.isCourseFavorited = !!fav;
          this.favoriteId = fav?.id ?? null;
          this.cdr.markForCheck();
        },
        error: () => {
          this.isCourseFavorited = false;
          this.favoriteId = null;
          this.cdr.markForCheck();
        },
      });
  }

  toggleFavorite(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId) return;

    if (this.isCourseFavorited) {
      const obs = this.favoriteId
        ? this.favoritesApiService.removeFavorite(this.favoriteId)
        : this.favoritesApiService.removeFavoriteByCourse(userId, courseId);
      obs.pipe(takeUntil(this.destroy$)).subscribe({
        next: () => {
          this.isCourseFavorited = false;
          this.favoriteId = null;
          this.cdr.markForCheck();
        },
        error: (err) => console.error('Error removing favorite:', err),
      });
    } else {
      this.favoritesApiService
        .addFavorite(userId, courseId)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res: any) => {
            const data = res?.data ?? res;
            this.isCourseFavorited = true;
            this.favoriteId = data?.id ?? null;
            this.cdr.markForCheck();
          },
          error: (err) => console.error('Error adding favorite:', err),
        });
    }
  }

  /** Whether the viewer owns/manages this course and so always has access. */
  get isCourseAuthor(): boolean {
    if (['organization', 'teacher'].includes(this.loginedUserRole)) {
      return true;
    }
    return this.resolveCreatorId() === (this.commonService.loginedUserInfo?.id ?? null);
  }

  get isPaidCourse(): boolean {
    return this.selectedCourseInfo?.priceModel === 'paid';
  }

  get priceLabel(): string {
    const amount = this.selectedCourseInfo?.priceAmount ?? 0;
    const currency = this.selectedCourseInfo?.priceCurrency || 'USD';
    return `${currency} ${amount.toFixed(2)}`;
  }

  get isEnrolled(): boolean {
    return !!this.access?.enrolled;
  }

  /** Authors always pass; otherwise follow the backend's computed access. */
  get hasAccess(): boolean {
    if (this.isCourseAuthor) {
      return true;
    }
    if (this.access) {
      return this.access.access;
    }
    // Before the check resolves, allow free courses and lock paid ones.
    return !this.isPaidCourse;
  }

  /** Paid course the student has not bought: content stays locked behind a CTA. */
  get showLockedOverlay(): boolean {
    return !this.isCourseAuthor && this.isPaidCourse && !this.hasAccess;
  }

  /** Show the enrol / buy panel to students who have not yet enrolled. */
  get showEnrolPanel(): boolean {
    if (this.isCourseAuthor || this.loginedUserRole !== 'student') {
      return false;
    }
    return !this.isEnrolled;
  }

  /** Load enrolment + access for the current student. */
  refreshAccess(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId || this.isCourseAuthor || this.loginedUserRole !== 'student') {
      return;
    }
    this.enrollmentFacade
      .checkAccess(userId, courseId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (access) => {
          this.access = access;
          this.cdr.markForCheck();
        },
        error: () => {
          this.access = null;
          this.cdr.markForCheck();
        },
      });
  }

  /** Open the group-assignment drawer (instructor/admin). */
  openBulkEnroll(): void {
    if (!this.selectedCourseInfo?.id) {
      return;
    }
    this.showBulkEnroll = true;
  }

  /** Close the group-assignment drawer. */
  closeBulkEnroll(): void {
    this.showBulkEnroll = false;
  }

  /** Enrol in a free course. */
  enroll(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId || this.enrolling) {
      return;
    }
    this.enrolling = true;
    const organizationId =
      this.session.organizationId() ||
      this.commonService.loginedUserInfo?.organization_id ||
      undefined;
    this.enrollmentFacade
      .enroll(userId, courseId, organizationId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.enrolling = false;
          this.commonService.openToaster({
            message: 'Enrolled successfully',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          this.refreshAccess();
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.enrolling = false;
          this.commonService.openToaster({
            message: err?.message || 'Could not enrol in this course',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
          this.cdr.markForCheck();
        },
      });
  }

  /** Acting user id for a purchase, if the current user can buy this course. */
  get checkoutUserId(): string {
    return this.commonService.loginedUserInfo?.id ?? '';
  }

  /** Organization id to attribute a purchase to, if any. */
  get checkoutOrganizationId(): string | undefined {
    return (
      this.session.organizationId() ||
      this.commonService.loginedUserInfo?.organization_id ||
      undefined
    );
  }

  /** Buy a paid course: open the demo checkout overlay. */
  purchase(): void {
    if (!this.checkoutUserId || !this.selectedCourseInfo?.id || this.enrolling) {
      return;
    }
    this.checkoutOpen = true;
    this.cdr.markForCheck();
  }

  /** Demo payment succeeded: close the overlay and refresh access. */
  onCheckoutPaid(): void {
    this.checkoutOpen = false;
    this.commonService.openToaster({
      message: 'Purchase complete. You now have access.',
      messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
    });
    this.refreshAccess();
    this.cdr.markForCheck();
  }

  /** Checkout dismissed without paying. */
  onCheckoutClosed(): void {
    this.checkoutOpen = false;
    this.cdr.markForCheck();
  }

  /**
   * Lessons grouped by module when any chapter has one; otherwise a single
   * untitled group preserving the flat list. Ungrouped chapters come last.
   */
  get lessonGroups(): { title: string | null; chapters: ChapterDetail[] }[] {
    const chapters = this.selectedCourseInfo?.chapterDetails ?? [];
    const hasModules = chapters.some((chapter) => (chapter.module ?? '').trim());
    if (!hasModules) {
      return [{ title: null, chapters }];
    }

    const modules = this.selectedCourseInfo?.modules ?? [];
    const order = modules
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((module) => module.title);

    const byTitle = new Map<string, ChapterDetail[]>();
    const ungrouped: ChapterDetail[] = [];
    chapters.forEach((chapter) => {
      const title = (chapter.module ?? '').trim();
      if (!title) {
        ungrouped.push(chapter);
        return;
      }
      const list = byTitle.get(title) ?? [];
      list.push(chapter);
      byTitle.set(title, list);
    });

    // Titles present on chapters but not in the modules list still render, after the ordered ones.
    const seen = new Set(order);
    const extraTitles = [...byTitle.keys()].filter((title) => !seen.has(title));
    const groups = [...order, ...extraTitles]
      .filter((title) => byTitle.has(title))
      .map((title) => ({ title, chapters: byTitle.get(title)! }));

    if (ungrouped.length) {
      groups.push({ title: 'Other lessons', chapters: ungrouped });
    }
    return groups;
  }

  /** Index of a chapter within the flat chapterDetails list (stable keys for the grouped view). */
  globalChapterIndex(chapter: ChapterDetail): number {
    return (this.selectedCourseInfo?.chapterDetails ?? []).findIndex((item) => item === chapter);
  }

  setDefaultVideo() {
    const firstChapter = this.selectedCourseInfo?.chapterDetails?.[0];
    this.activeChapter = firstChapter ?? ({} as ChapterDetail);
    this.activeVideoInfo = firstChapter?.fileDetails?.[0] ?? ({} as FileDetail);
    this.activeVideoDescription = firstChapter?.fileDetails?.[0]?.description ?? '';
    this.refreshPlayback();
    if (firstChapter) {
      this.expandedChapterIds.add(this.chapterKey(firstChapter, 0));
    }
  }

  /**
   * Mint an access-checked playback URL for the active video. Public assets and
   * external links come back unchanged; private content gets a short-lived
   * signed URL. Resets the re-mint guard for the new source.
   */
  private refreshPlayback(): void {
    this.remintAttempted = false;
    this.mintPlaybackUrl();
  }

  private mintPlaybackUrl(): void {
    const fileUrl = this.activeVideoInfo?.fileURL;
    if (!fileUrl) {
      this.playbackUrl = '';
      return;
    }
    this.mediaUrlApi
      .getSignedUrl({ fileUrl, courseId: this.selectedCourseInfo?.id })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.playbackUrl = res.url || '';
          this.cdr.markForCheck();
        },
        error: () => {
          this.playbackUrl = '';
          this.cdr.markForCheck();
        },
      });
  }

  /** Player reported a load error: re-mint once (covers an expired signed URL). */
  onPlaybackError(): void {
    if (this.remintAttempted) {
      return;
    }
    this.remintAttempted = true;
    this.mintPlaybackUrl();
  }
  triggerMenu() {
    this.btnTrigger().nativeElement.click();
    this.mobMenu = false;
  }
  mobileMenu() {
    this.mobMenu = !this.mobMenu;
  }

  openCourseAccordian(chapterDetails: ChapterDetail, index: number) {
    const key = this.chapterKey(chapterDetails, index);
    const wasExpanded = this.expandedChapterIds.has(key);
    this.activeChapter = chapterDetails;
    this.toggleChapterExpanded(chapterDetails, index);
    if (!wasExpanded) {
      const firstVideo = chapterDetails.fileDetails?.[0];
      if (firstVideo && firstVideo.id !== this.activeVideoInfo?.id) {
        this.changeVideoUrl(firstVideo);
      }
    }
  }

  isChapterExpanded(chapterDetails: ChapterDetail, index: number): boolean {
    return this.expandedChapterIds.has(this.chapterKey(chapterDetails, index));
  }

  private toggleChapterExpanded(chapterDetails: ChapterDetail, index: number): void {
    const key = this.chapterKey(chapterDetails, index);
    if (this.expandedChapterIds.has(key)) {
      this.expandedChapterIds.delete(key);
    } else {
      this.expandedChapterIds.add(key);
    }
  }

  private chapterKey(chapterDetails: ChapterDetail, index: number): string {
    return chapterDetails.id || `chapter-${index}`;
  }
  changeVideoUrl(fileDetails: FileDetail) {
    if (this.activeVideoInfo?.id !== fileDetails.id) {
      this.videoStatusInfo = {} as ICourseStatus;
    }
    this.activeVideoInfo = fileDetails;
    this.activeVideoDescription = fileDetails.description;
    this.refreshPlayback();
    const chapterIndex = this.selectedCourseInfo.chapterDetails?.findIndex(
      (chapter) => chapter.id === fileDetails.parentId
    );
    if (chapterIndex != null && chapterIndex >= 0) {
      const chapter = this.selectedCourseInfo.chapterDetails[chapterIndex];
      this.activeChapter = chapter;
      this.expandedChapterIds.add(this.chapterKey(chapter, chapterIndex));
    }
    this.checkActiveVideoStatus();
  }
  handleStartAssessment() {
    this.setActiveTab('assessment');
  }
  logOut() {
    this.logoutService.logOutApplication();
  }
  videoDurationHandler(duration: number) {
    this.videoDuration = this.courseDetailsService.formatDuration(duration);
  }
  /** Downloads require access; blocks and warns when the student is not entitled. */
  private canDownload(): boolean {
    if (this.hasAccess) {
      return true;
    }
    this.commonService.openToaster({
      message: this.isPaidCourse
        ? 'Buy this course to download its resources.'
        : 'Enrol in this course to download its resources.',
      messageType: TOASTER_MESSAGE_TYPE.ERROR,
    });
    return false;
  }

  downloadMaterial(type: string) {
    if (!this.canDownload()) {
      return;
    }
    if (type === 'VIDEO') {
      this.fileDownloadService.downloadFile(
        this.activeVideoInfo.fileURL,
        this.activeVideoInfo.name ?? '',
        this.destroy$,
        this.selectedCourseInfo?.id
      );
    } else {
      this.activeChapter.attachments.forEach((attachment) => {
        this.fileDownloadService.downloadFile(
          attachment.fileURL,
          attachment.name ?? '',
          this.destroy$,
          this.selectedCourseInfo?.id
        );
      });
    }
  }
  videoStatusUpdateHandler(triggerType: string) {
    if (triggerType === 'PAUSE' || triggerType === 'ENDED' || !this.courseStatusInfo?.id) {
      this.updateVideoStatus(undefined, true);
    }
  }
  async onCourseRatingChange(event?: ClickEvent): Promise<void> {
    if (!event?.rating || this.ratingSaving || !this.canRateCourse) {
      return;
    }

    this.courseRating = event.rating;
    this.ratingSaving = true;
    try {
      await this.courseDetailsService.saveCourseLevelRating(
        {
          rating: event.rating,
          courseId: this.selectedCourseInfo.id,
          courseRatingStatusInfo: this.courseRatingStatusInfo,
        },
        this.destroy$
      );
    } finally {
      this.ratingSaving = false;
      this.cdr.markForCheck();
    }
  }

  checkCourseRatingStatus(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId) {
      return;
    }

    const courseRatingStatus = this.courseDetailsService.courseStatusList.find(
      (status) =>
        status.createdBy === userId &&
        status.parentId === courseId &&
        status.parentType === 'Course'
    );

    this.courseRatingStatusInfo = courseRatingStatus ?? ({} as ICourseStatus);
    this.courseRating = courseRatingStatus?.rating ?? 0;
  }

  get canRateCourse(): boolean {
    return this.loginedUserRole === 'student';
  }

  /** Saved playback position for the active video, so it resumes where the learner left off. */
  get resumePosition(): number {
    const saved = this.videoStatusInfo?.positionSeconds;
    return saved != null && saved > 0 ? saved : 0;
  }

  // --- Lesson notes & bookmarks --------------------------------------------

  private loadNotes(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId) {
      return;
    }
    this.notesFacade.all$.pipe(takeUntil(this.destroy$)).subscribe((notes) => {
      this.allNotes = notes;
      this.cdr.markForCheck();
    });
    this.notesFacade.load(userId, courseId);
  }

  /** Notes for the active lesson. */
  get lessonNotes(): ILessonNote[] {
    const fileId = this.activeVideoInfo?.id;
    return this.allNotes.filter((note) => note.kind === 'note' && note.fileId === fileId);
  }

  /** Bookmarks for the active lesson, earliest position first. */
  get lessonBookmarks(): ILessonNote[] {
    const fileId = this.activeVideoInfo?.id;
    return this.allNotes
      .filter((note) => note.kind === 'bookmark' && note.fileId === fileId)
      .sort((a, b) => (a.positionSeconds ?? 0) - (b.positionSeconds ?? 0));
  }

  addNote(): void {
    const content = this.newNoteText.trim();
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!content || !userId || !courseId) {
      return;
    }
    this.notesFacade.create({
      userId,
      courseId,
      fileId: this.activeVideoInfo?.id ?? null,
      kind: 'note',
      content,
    });
    this.newNoteText = '';
  }

  addBookmark(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId || !this.activeVideoInfo?.id) {
      return;
    }
    const position = this.videoPlayerComponent()?.getVideoTimeUpdate?.currentTime ?? 0;
    this.notesFacade.create({
      userId,
      courseId,
      fileId: this.activeVideoInfo.id,
      kind: 'bookmark',
      content: this.newBookmarkLabel.trim() || null,
      positionSeconds: Math.round(position * 100) / 100,
    });
    this.newBookmarkLabel = '';
  }

  deleteNote(id: string): void {
    this.notesFacade.remove(id);
  }

  /** Jump the player to a bookmark's timestamp. */
  jumpToBookmark(bookmark: ILessonNote): void {
    if (bookmark.positionSeconds == null) {
      return;
    }
    this.videoPlayerComponent()?.seekTo(bookmark.positionSeconds);
  }

  /** mm:ss label for a bookmark position. */
  formatBookmarkTime(seconds: number | null): string {
    const total = Math.max(0, Math.floor(seconds ?? 0));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  // --- Announcements -------------------------------------------------------

  private loadAnnouncements(): void {
    const courseId = this.selectedCourseInfo?.id;
    if (!courseId) {
      return;
    }
    this.announcementsFacade.announcements$
      .pipe(takeUntil(this.destroy$))
      .subscribe((announcements) => {
        this.announcements = announcements;
        this.cdr.markForCheck();
      });
    this.announcementsFacade.load(courseId);
  }

  postAnnouncement(): void {
    const title = this.newAnnouncementTitle.trim();
    const body = this.newAnnouncementBody.trim();
    const courseId = this.selectedCourseInfo?.id;
    const createdBy = this.commonService.loginedUserInfo?.id;
    if (!title || !body || !courseId || !createdBy || !this.isCourseAuthor) {
      return;
    }
    this.announcementsFacade.create(courseId, createdBy, title, body);
    this.newAnnouncementTitle = '';
    this.newAnnouncementBody = '';
  }

  deleteAnnouncement(id: string): void {
    if (!this.isCourseAuthor) {
      return;
    }
    this.announcementsFacade.remove(id);
  }

  // --- Certificate ---------------------------------------------------------

  /** Student-only: load completion + eligibility for the certificate card. */
  private refreshCertificate(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (!userId || !courseId || this.isCourseAuthor || this.loginedUserRole !== 'student') {
      return;
    }
    this.certificatesFacade
      .check(userId, courseId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (eligibility) => {
          this.certificateEligibility = eligibility;
          this.cdr.markForCheck();
        },
        error: () => {
          this.certificateEligibility = null;
        },
      });
  }

  claimCertificate(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseId = this.selectedCourseInfo?.id;
    if (
      !userId ||
      !courseId ||
      this.claimingCertificate ||
      !this.certificateEligibility?.eligible
    ) {
      return;
    }
    this.claimingCertificate = true;
    this.certificatesFacade
      .issue(userId, courseId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (certificate) => {
          this.claimingCertificate = false;
          if (this.certificateEligibility) {
            this.certificateEligibility = {
              ...this.certificateEligibility,
              issued: true,
              certificate,
            };
          }
          this.commonService.openToaster({
            message: 'Certificate issued',
            messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
          });
          this.cdr.markForCheck();
        },
        error: () => {
          this.claimingCertificate = false;
          this.commonService.openToaster({
            message: 'Could not issue certificate',
            messageType: TOASTER_MESSAGE_TYPE.ERROR,
          });
        },
      });
  }

  /** Open a printable certificate view in a new window. */
  printCertificate(): void {
    const certificate = this.certificateEligibility?.certificate;
    if (!certificate) {
      return;
    }
    const learner =
      this.commonService.loginedUserInfo?.name ||
      this.commonService.loginedUserInfo?.email ||
      'Learner';
    openCertificatePrint({
      learner,
      courseTitle: this.selectedCourseInfo?.courseTitle ?? '',
      serial: certificate.serial,
      issuedAt: certificate.issuedAt,
    });
  }

  async updateVideoStatus(event?: ClickEvent, isVideo?: boolean) {
    if (event?.rating) {
      this.videoRating = event?.rating;
    }
    const videoTimeInfo = this.videoPlayerComponent()?.getVideoTimeUpdate ?? {
      currentTime: 0,
      duration: 0,
    };
    const videoPercentage =
      videoTimeInfo.duration > 0 ? (videoTimeInfo.currentTime / videoTimeInfo.duration) * 100 : 0;
    await this.courseDetailsService.saveCourseRating(
      {
        isVideo: isVideo,
        videoPercentage: videoPercentage,
        positionSeconds: videoTimeInfo.currentTime,
        activeFile: this.activeVideoInfo,
        activeChapter: this.activeChapter,
        videoStatusInfo: this.videoStatusInfo,
        courseStatusInfo: this.courseStatusInfo,
        rating: event?.rating || this.videoRating,
      },
      this.destroy$
    );
    setTimeout(() => {
      this.checkAssesmentView();
      this.cdr.markForCheck();
    }, 1000);
    this.cdr.markForCheck();
  }
  checkActiveVideoStatus() {
    const userId = this.commonService.loginedUserInfo?.id;
    const courseStatusInfo = this.courseDetailsService.courseStatusList.find(
      (courseStatus) =>
        courseStatus.createdBy === userId && courseStatus.parentId === this.activeVideoInfo.parentId
    );
    const videoStatusInfo = this.courseDetailsService.courseStatusList.find(
      (courseStatus) =>
        courseStatus.createdBy === userId && courseStatus.parentId === this.activeVideoInfo.id
    );

    this.courseStatusInfo = courseStatusInfo ?? ({} as ICourseStatus);
    this.videoStatusInfo = videoStatusInfo ?? ({} as ICourseStatus);
    if (courseStatusInfo?.rating != null) {
      this.videoRating = courseStatusInfo.rating;
    }
  }
  previewDocument(attachment: IAttachmentObjectInfo) {
    this.commonService.openPopupModel({
      url: attachment.fileURL,
      data: attachment,
      title: attachment.name,
      fileType: 'ATTACHMENT',
      componentName: COMPONENT_NAME.FILE_VIEWER,
    });
  }
  downloadFile(attachment: IAttachmentObjectInfo) {
    if (!this.canDownload()) {
      return;
    }
    this.fileDownloadService.downloadFile(
      attachment.fileURL,
      attachment.name ?? '',
      this.destroy$,
      this.selectedCourseInfo?.id
    );
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  openAttachmentAccordian(event: Event) {
    const element = event.currentTarget as HTMLElement;
    element.classList.toggle('active');
    const panel = element.nextElementSibling as HTMLElement | null;
    if (!panel) return;
    if (panel.style.maxHeight) {
      panel.style.maxHeight = '';
    } else {
      panel.style.maxHeight = panel.scrollHeight + 'px';
    }
  }
  checkAssesmentView() {
    let completedLessonCount: number = 0;
    this.selectedCourseInfo.chapterDetails.forEach((chapterDetails, index) => {
      const chapterCompleted = chapterDetails.fileDetails.every((fileDetails) => {
        return this.courseDetailsService.courseStatusList.find(
          (courseStatus) =>
            courseStatus.parentId === fileDetails.id && +courseStatus.percentage === 100
        );
      });
      if (chapterCompleted) {
        completedLessonCount = (completedLessonCount || 0) + 1;
      }
      if (index + 1 === this.selectedCourseInfo.chapterDetails.length) {
        if (completedLessonCount === this.selectedCourseInfo.chapterDetails.length) {
          this.showQuestionAnswer = true;
        }
      }
    });
  }
  setActiveTab(tab: string) {
    if (tab === 'ai') {
      this.aiLessons = (this.selectedCourseInfo?.chapterDetails ?? []).flatMap((chapter) =>
        (chapter.fileDetails ?? []).map((file) => ({
          id: file.id,
          label: `${chapter.chapterTitle} › ${file.name || file.description || 'Lesson'}`,
        }))
      );
    }
    this.activeTab = tab;
  }

  get heroTitle(): string {
    return (this.selectedCourseInfo?.courseTitle || 'PetaxAI Learning').toUpperCase();
  }

  get courseAccess(): 'public' | 'private' {
    return this.selectedCourseInfo?.access === 'private' ? 'private' : 'public';
  }

  get heroSubtitle(): string {
    if (!this.demoModeService.isDemoMode) {
      return '';
    }
    return this.demo.heroSubtitle;
  }

  get descriptionHtml(): string {
    const raw =
      this.selectedCourseInfo?.courseDescription ||
      (this.demoModeService.isDemoMode ? this.demo.descriptionFallback : '');
    if (!raw) {
      return '';
    }
    const escaped = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const highlights = [
      '3D sculpting process',
      'concept sketch',
      'topology',
      'rendering',
      'presented render',
      'PetaxAI Learning',
      'sculpting process',
      'Warhorse',
    ];
    let html = escaped;
    highlights.forEach((term) => {
      const re = new RegExp(`\\b(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'gi');
      html = html.replace(re, '<span class="cd-highlight">$1</span>');
    });
    return html;
  }

  get chapterMaterialsDisplay(): ChapterMaterialsGroup[] {
    const chapters = this.selectedCourseInfo?.chapterDetails ?? [];
    const liveGroups: ChapterMaterialsGroup[] = [];

    chapters.forEach((chapter, index) => {
      const attachments = chapter.attachments ?? [];
      if (!attachments.length) {
        return;
      }

      liveGroups.push({
        chapterId: chapter.id || `chapter-${index}`,
        chapterLabel: this.chapterLabel(chapter, index),
        materials: attachments.map((item, attIndex) => ({
          id: `${chapter.id || index}-material-${attIndex}`,
          name: item.name || `Attachment ${attIndex + 1}`,
          type: this.guessMaterialType(item.name || ''),
          attachment: item,
        })),
      });
    });

    if (liveGroups.length) {
      return liveGroups;
    }

    return this.demoModeService.isDemoMode ? this.demo.materialsByChapter : [];
  }

  chapterLabel(chapter: ChapterDetail, index: number): string {
    const title = chapter.chapterTitle?.trim() || `Lesson ${index + 1}`;
    if (/^chapter\s+\d+/i.test(title)) {
      return title;
    }
    return `Chapter ${index + 1}: ${title}`;
  }

  materialTypeLabel(type: CourseMaterialItem['type']): string {
    if (type === 'psd') return 'PSD';
    if (type === 'pdf') return 'PDF';
    return 'ZIP';
  }

  guessMaterialType(name: string): CourseMaterialItem['type'] {
    const lower = name.toLowerCase();
    if (lower.endsWith('.psd')) return 'psd';
    if (lower.endsWith('.pdf')) return 'pdf';
    return 'zip';
  }

  downloadMaterialItem(
    material: CourseMaterialItem & { attachment?: IAttachmentObjectInfo }
  ): void {
    if (!this.canDownload()) {
      return;
    }
    const attachment = this.resolveMaterialAttachment(material);
    if (attachment) {
      this.downloadFile(attachment);
    }
  }

  previewMaterialItem(material: CourseMaterialItem & { attachment?: IAttachmentObjectInfo }): void {
    const attachment = this.resolveMaterialAttachment(material);
    if (attachment?.fileURL) {
      this.previewDocument(attachment);
    }
  }

  private resolveMaterialAttachment(
    material: CourseMaterialItem & { attachment?: IAttachmentObjectInfo }
  ): IAttachmentObjectInfo | undefined {
    if (material.attachment) {
      return material.attachment;
    }
    const attachments = this.selectedAttachmentList || [];
    const byName = attachments.find((a: IAttachmentObjectInfo) => a.name === material.name);
    if (byName) {
      return byName;
    }
    const index = Number.parseInt(material.id.replace('material-', ''), 10);
    if (!Number.isNaN(index) && attachments[index]) {
      return attachments[index];
    }
    return undefined;
  }

  get courseCreator(): CreatedBy | undefined {
    const creator = this.selectedCourseInfo?.createdBy as CreatedBy | string | undefined;
    if (!creator || typeof creator === 'string') {
      return undefined;
    }
    return creator;
  }

  get teacherName(): string {
    const creator = this.teacherDetails ?? this.courseCreator;
    if (!creator) {
      return 'Teacher';
    }
    const first = (creator.firstName || creator.first_name || '').trim();
    const last = (creator.lastName || creator.last_name || '').trim();
    return `${first} ${last}`.trim() || 'Teacher';
  }

  get teacherImage(): string {
    const creator = this.teacherDetails ?? this.courseCreator;
    const img = creator?.profileImage || creator?.profile_image || '';
    return img ? this.commonService.decodeUrl(img) : this.brandLogo;
  }

  get teacherBio(): string {
    const about = this.teacherDetails?.about?.trim();
    if (about) {
      return about;
    }
    return this.demoModeService.isDemoMode ? this.demo.teacherBio : '';
  }

  get courseStatusLevel(): string {
    return this.courseDetailsService.resolveCourseStatusLevel(this.selectedCourseInfo);
  }

  get courseCompletionPercent(): number {
    const chapters = this.selectedCourseInfo?.chapterDetails;
    if (!chapters?.length) return 0;

    let total = 0;
    let count = 0;
    chapters.forEach((chapter) => {
      (chapter.fileDetails || []).forEach((file) => {
        total += this.getFileWatchPercentage(file.id);
        count++;
      });
    });

    return count ? Math.round(total / count) : 0;
  }

  chapterProgress(chapter: ChapterDetail): number {
    const files = chapter.fileDetails || [];
    if (!files.length) return 0;

    const total = files.reduce((sum, file) => sum + this.getFileWatchPercentage(file.id), 0);
    return Math.round(total / files.length);
  }

  private getFileWatchPercentage(fileId: string): number {
    const userId = this.commonService.loginedUserInfo?.id;
    if (!userId || !fileId) return 0;

    const status = this.courseDetailsService.courseStatusList.find(
      (item) => item.createdBy === userId && item.parentId === fileId
    );
    const percentage = status?.percentage != null ? +status.percentage : 0;
    return Math.min(100, Math.max(0, percentage));
  }

  ringOffset(percent: number): number {
    const safe = Math.min(100, Math.max(0, percent));
    return this.ringCircumference * (1 - safe / 100);
  }
}
