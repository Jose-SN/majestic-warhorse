import { ChangeDetectionStrategy, Component, ElementRef, computed, signal, viewChild, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CoursesService } from './courses.service';
import { Subject, takeUntil } from 'rxjs';
import { ICourseList } from '@shared-services';
import { LogoutService } from '@web-app/core/auth/logout.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { SearchFilterPipe } from '@web-app/shared/pipes/search-filter.pipe';
import { CourseDetailsService } from '../course-details/course-details.service';
import { StarRatingModule } from 'angular-star-rating';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';

@Component({
  selector: 'app-courses',
  imports: [FormsModule, CommonModule, SearchFilterPipe, StarRatingModule],
  templateUrl: './courses.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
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
  /** Author-facing lifecycle filter and list sort (students always see published only). */
  readonly statusFilter = signal<'all' | 'draft' | 'published' | 'archived'>('all');
  readonly sortBy = signal<'newest' | 'title' | 'progress'>('newest');

  /** Courses after the author status filter and the chosen sort, before text/tab search. */
  readonly displayCourseList = computed<ICourseList[]>(() => {
    const status = this.statusFilter();
    const sort = this.sortBy();
    const list = this.courseList().filter((course) =>
      status === 'all' ? true : (course.status ?? 'published') === status
    );
    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sort === 'title') {
        return (a.courseTitle || '').localeCompare(b.courseTitle || '');
      }
      if (sort === 'progress') {
        return this.percentValue(b.completionPercent) - this.percentValue(a.completionPercent);
      }
      return new Date(b.creation_date).getTime() - new Date(a.creation_date).getTime();
    });
    return sorted;
  });
  readonly btnTrigger = viewChild.required<ElementRef<HTMLButtonElement>>('btnTrigger');
  constructor(
    private coursesService: CoursesService,
    private logoutService: LogoutService,
    private commonService: CommonService,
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
    // Navigate by id so the details page survives refresh and deep links; the
    // course is passed in state as a fast path to skip a re-fetch when present.
    void this.router.navigate([DASHBOARD_NAV_ROUTES.courseDetailsFor(selectedCourse.id)], {
      state: { selectedCourse },
    });
  }
  logOut() {
    this.logoutService.logOutApplication();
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

  get isAuthor(): boolean {
    return ['organization', 'teacher'].includes(this.loginedUserPrivilege);
  }

  setStatusFilter(status: 'all' | 'draft' | 'published' | 'archived'): void {
    this.statusFilter.set(status);
  }

  setSortBy(sort: 'newest' | 'title' | 'progress'): void {
    this.sortBy.set(sort);
  }

  /** Completion as 0–100 for the progress bar. */
  progress(course: ICourseList): number {
    return Math.min(100, Math.max(0, this.percentValue(course.completionPercent)));
  }

  /** Chip colours for the learner status level (New / Progress / Completed). */
  statusChipClass(level: string): string {
    switch (level.toLowerCase()) {
      case 'completed':
        return 'bg-cat-green-soft text-cat-green-fg';
      case 'progress':
        return 'bg-cat-amber-soft text-content';
      default:
        return 'bg-primary-soft text-link';
    }
  }

  private percentValue(percent?: string): number {
    const parsed = parseInt((percent ?? '').replace('%', ''), 10);
    return Number.isFinite(parsed) ? parsed : 0;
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
