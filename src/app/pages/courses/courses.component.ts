import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CoursesService } from './courses.service';
import { Subject, takeUntil } from 'rxjs';
import { ICourseList } from './modal/course-list';
import { AuthService } from 'src/app/services/api-service/auth.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import { SearchFilterPipe } from 'src/app/shared/pipes/search-filter.pipe';
import { CourseDetailsService } from '../course-details/course-details.service';
import { StarRatingModule } from 'angular-star-rating';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';

@Component({
  selector: 'app-courses',
  imports: [FormsModule, CommonModule, SearchFilterPipe, StarRatingModule],
  templateUrl: './courses.component.html',
  styleUrl: './courses.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoursesComponent implements OnInit, OnDestroy {
  public profileUrl: string = '';
  public mobMenu: boolean = false;
  readonly courseList = signal<ICourseList[]>([]);
  readonly coursesLoading = signal(true);
  public activeFilterTab: string = 'All';
  readonly searchText = signal('');
  public loginedUserPrivilege: string = '';
  private destroy$ = new Subject<void>();
  filterList: string[] = ['All', 'New', 'Progress', 'Completed'];
  readonly btnTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('btnTrigger');
  constructor(
    private coursesService: CoursesService,
    private authService: AuthService,
    private commonService: CommonService,
    private dashboardService: DashboardService,
    private courseDetailsService: CourseDetailsService,
    private router: Router
  ) {
    this.profileUrl = this.commonService.decodeUrl(
      (this.commonService.loginedUserInfo.profileImage ||
        this.commonService.loginedUserInfo.profile_image) ??
        ''
    );
  }
  async ngOnInit(): Promise<void> {
    this.loginedUserPrivilege = this.commonService.loginedUserInfo?.role || '';
    await this.courseDetailsService.getCourseStatusList(
      this.courseDetailsService.getOrganizationStatusQuery()
    );
    this.commonService
      .getCommonSearchText()
      .pipe(takeUntil(this.destroy$))
      .subscribe((searchText) => {
        this.searchText.set(searchText);
      });
    this.fetchCourseList();
  }
  triggerMenu() {
    this.btnTrigger().nativeElement.click();
    this.mobMenu = false;
  }
  mobileMenu() {
    this.mobMenu = !this.mobMenu;
  }
  openCourseDetailsPage(selectedCourse: ICourseList) {
    this.dashboardService.setCourseDetailsInfo({
      selectedCourse: selectedCourse,
      showCourseDetail: true,
    });
  }
  logOut() {
    this.authService.logOutApplication();
  }
  navigateToCourseUpload(): void {
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courseUpload]);
  }

  openEditCourse(course: ICourseList, event: Event): void {
    event.stopPropagation();
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courseUpload], {
      queryParams: { courseId: course.id },
    });
  }
  setActiveFilterTab(filter: string) {
    this.activeFilterTab = filter;
    // filter the course list
  }
  trackByIndex(index: number, item: any): number {
    return index;
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  fetchCourseList() {
    this.coursesLoading.set(true);
    this.coursesService
      .getCourseList()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (courses) => {
          this.courseList.set(courses);
          this.coursesLoading.set(false);
        },
        error: () => {
          this.courseList.set([]);
          this.coursesLoading.set(false);
        },
      });
  }
}
