import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsyncPipe, CommonModule } from '@angular/common';
import { CommonSliderComponent } from 'src/app/components/common-slider/common-slider.component';
import { of, Subject, Subscription, takeUntil } from 'rxjs';
import { CoursesService } from '../courses/courses.service';
import { CourseUploadService } from '../course-upload/course-upload.service';
import { ICourseList } from '../courses/modal/course-list';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import { CourseDetailsService } from '../course-details/course-details.service';
import { Router } from '@angular/router';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { UserModel } from '../login-page/model/user-model';
import { SearchFilterPipe } from 'src/app/shared/pipes/search-filter.pipe';
import { StarRatingModule } from 'angular-star-rating';

@Component({
  selector: 'app-course-overview',
  imports: [
    FormsModule,
    CommonModule,
    SearchFilterPipe,
    StarRatingModule,
  ],
  templateUrl: './course-overview.component.html',
  styleUrl: './course-overview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseOverviewComponent implements OnInit, OnDestroy {
  public mobMenu: boolean = false;
  public profileUrl: string = '';
  public showSliderView: boolean = false;
  readonly courseLists = signal<ICourseList[]>([]);
  public loginedUserPrivilege: string = '';
  readonly dashboardOverview = signal<any>({
    coursesUploaded: 0,
  });
  public isOnline: boolean = navigator.onLine;
  readonly teachersList = signal<UserModel[]>([]);
  readonly studentsList = signal<UserModel[]>([]);
  private destroy$ = new Subject<void>();
  readonly searchText = signal('');
  readonly btnTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('btnTrigger');
  constructor(
    private courseUploadService: CourseUploadService,
    private logoutService: LogoutService,
    private iam: IamFacade,
    public commonService: CommonService,
    public dashboardService: DashboardService,
    private courseDetailsService: CourseDetailsService,
    private router: Router
  ) {
    this.fetchCourseList();
    this.profileUrl = this.commonService.decodeUrl(
      (this.commonService.loginedUserInfo?.profileImage ||
        this.commonService.loginedUserInfo?.profile_image) ??
        ''
    );
  }
  async ngOnInit() {
    this.loginedUserPrivilege = this.commonService.loginedUserInfo?.role || '';
    this.commonService.onlineStatusChanged
      .pipe(takeUntil(this.destroy$))
      .subscribe((status: boolean) => {
        this.isOnline = status;
      });
    // Fetch all users first to populate allUsersList
    this.commonService.alluserList = await this.iam.loadUsers();
    if (this.commonService?.allUsersList.length) {
      this.commonService.allUsersList.forEach((user) => {
        switch (user.role) {
          case 'teacher':
            this.teachersList.update((list) => list.concat(user));
            break;
          case 'student':
            this.studentsList.update((list) => list.concat(user));
            break;
        }
      });
    }
    // Fetch dashboard overview AFTER allUsersList is populated
    await this.fetchDashboardOverview();
    this.commonService
      .getCommonSearchText()
      .pipe(takeUntil(this.destroy$))
      .subscribe((searchText) => {
        this.searchText.set(searchText);
      });
  }
  triggerMenu() {
    this.btnTrigger().nativeElement.click();
    this.mobMenu = false;
  }
  mobileMenu() {
    this.mobMenu = !this.mobMenu;
  }
  openCourseUploadSlider() {
    this.showSliderView = !this.showSliderView;
  }
  sliderActiveRemove(): void {
    this.showSliderView = false;
  }
  async fetchCourseList() {
    const courseLists = await this.courseUploadService.fetchUploadedCourses();
    await this.courseDetailsService.getCourseStatusList(
      this.courseDetailsService.getOrganizationStatusQuery()
    );
    courseLists.forEach((course) => {
      let averageRating = 0;
      let completedLessonCount = 0;
      course.chapterDetails.forEach((chapterDetails, index) => {
        const chapterCompleted = chapterDetails.fileDetails.every((fileDetails) => {
          return this.courseDetailsService.courseStatusList.find(
            (courseStatus) =>
              courseStatus.parentId === fileDetails.id && +courseStatus.percentage === 100
          );
        });
        const rating = chapterDetails.fileDetails.reduce((accumulator, current) => {
          const selectedRating = this.courseDetailsService.courseStatusList.find(
            (courseStatus) =>
              courseStatus.createdBy === this.commonService.loginedUserInfo.id &&
              courseStatus.parentId === current.parentId
          );
          accumulator = selectedRating?.rating || accumulator;
          return accumulator;
        }, 0);
        if (rating) {
          averageRating =
            averageRating + Math.round((rating / chapterDetails.fileDetails.length) * 100) / 100;
        }
        if (chapterCompleted) {
          completedLessonCount = (completedLessonCount || 0) + 1;
        }
        if (index + 1 === course.chapterDetails.length) {
          course.chapterCompletedCount = completedLessonCount || 0;
          course.completionPercent = `${(completedLessonCount / course.chapterDetails.length) * 100}%`;
          course.averageRating = averageRating;
        }
      });
    });
    this.courseLists.set(courseLists);
  }
  logOut() {
    this.logoutService.logOutApplication();
  }
  openCourseDetailsPage(selectedCourse: ICourseList) {
    // Navigate by id so the details page survives refresh and deep links; the
    // course is passed in state as a fast path to skip a re-fetch when present.
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courseDetailsFor(selectedCourse.id)], {
      state: { selectedCourse },
    });
  }
  async fetchDashboardOverview() {
    this.dashboardOverview.set(await this.dashboardService.fetchUploadedCourseCount());
  }

  hasDashboardData(): boolean {
    const overview = this.dashboardOverview();
    return overview && Object.keys(overview).length > 0;
  }

  navigateToPrimaryStat(): void {
    const route = ['organization', 'teacher'].includes(this.loginedUserPrivilege)
      ? DASHBOARD_NAV_ROUTES.teachers
      : DASHBOARD_NAV_ROUTES.students;
    void this.router.navigate([route]);
  }

  navigateToSecondaryStat(): void {
    const route = ['organization', 'teacher'].includes(this.loginedUserPrivilege)
      ? DASHBOARD_NAV_ROUTES.students
      : DASHBOARD_NAV_ROUTES.courses;
    void this.router.navigate([route]);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
