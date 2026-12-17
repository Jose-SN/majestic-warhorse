import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ReportingFacade } from '@shared-services/store/reporting/reporting.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { IReportCourseRow, IReportFollowUp } from '@shared-services/api-service/reporting-api.service';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { displayName, initials, plural } from '../learning-shared/person.utils';
import { downloadCsv } from './report-csv';

/** Who the report is about and how it is framed. */
type ReportView = 'org' | 'impersonating' | 'teacher';

interface Kpi {
  label: string;
  value: string;
  hint: string;
}

interface TeacherCard {
  id: string;
  name: string;
  courses: number;
  enrolments: number;
}

/**
 * Course and assessment report. The server scopes it from the signed-in role:
 * an organization sees every course in the organization, with the students who
 * need follow-up and the strongest assessment, and can open any teacher's
 * report (`/reports/teacher/:teacherId`, read-only); a teacher sees the courses
 * they created, in the same layout the organization sees when it opens them.
 */
@Component({
  selector: 'app-reports',
  imports: [RouterLink],
  templateUrl: './reports.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsComponent implements OnInit {
  private readonly facade = inject(ReportingFacade);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly initials = initials;

  readonly report = toSignal(this.facade.report$, { initialValue: null });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  readonly isOrganization = this.commonService.loginedUserInfo?.role === 'organization';
  readonly teacherId = signal<string | null>(null);
  private readonly teacherNames = signal<Map<string, string>>(new Map());
  private readonly studentNames = signal<Map<string, string>>(new Map());

  readonly view = computed<ReportView>(() => {
    if (!this.isOrganization) return 'teacher';
    return this.teacherId() ? 'impersonating' : 'org';
  });

  /** The teacher being viewed (organization view of one teacher). */
  readonly viewedName = computed(() => {
    const id = this.teacherId();
    return (id && this.teacherNames().get(id)) || 'Teacher';
  });

  readonly teacherOptions = computed(() =>
    [...this.teacherNames()].map(([id, name]) => ({ id, name: name || 'Teacher' }))
  );

  readonly kpis = computed<Kpi[]>(() => {
    const s = this.report()?.summary;
    if (!s) return [];
    const unpublished = s.totalCourses - s.publishedCourses;
    const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—');
    return [
      { label: 'Courses', value: String(s.totalCourses), hint: unpublished ? `${unpublished} unpublished` : 'All published' },
      { label: 'Published', value: String(s.publishedCourses), hint: `${percent(s.publishedCourses, s.totalCourses)} of courses` },
      { label: 'Enrolments', value: String(s.totalEnrolments), hint: s.totalCourses ? `${Math.round(s.totalEnrolments / s.totalCourses)} per course` : '' },
      { label: 'Certificates', value: String(s.totalCertificates), hint: `${percent(s.totalCertificates, s.totalEnrolments)} of enrolments` },
      { label: 'Avg score', value: s.totalGradedAttempts ? `${s.averageScorePercent}%` : '—', hint: plural(s.totalGradedAttempts, 'graded attempt') },
      { label: 'Pass rate', value: s.totalGradedAttempts ? `${s.passRatePercent}%` : '—', hint: 'Share of attempts passed' },
    ];
  });

  /** Every teacher on the roster with what they teach, for the organization view. */
  readonly teacherCards = computed<TeacherCard[]>(() => {
    const courses = this.report()?.courses ?? [];
    return this.teacherOptions().map((teacher) => {
      const mine = courses.filter((c) => c.createdBy === teacher.id);
      return {
        id: teacher.id,
        name: teacher.name,
        courses: mine.length,
        enrolments: mine.reduce((n, c) => n + c.enrolledCount, 0),
      };
    });
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const teacherId = params.get('teacherId');
      if (teacherId && !this.isOrganization) {
        // Only an organization admin may open another teacher's report.
        void this.router.navigate([this.routes.reports], { replaceUrl: true });
        return;
      }
      this.teacherId.set(teacherId);
      this.facade.load(teacherId || undefined);
    });
    if (this.isOrganization) {
      void this.loadNames();
    }
  }

  openTeacher(teacherId: string): void {
    void this.router.navigate([this.routes.teacherReportFor(teacherId)]);
  }

  studentName(followUp: IReportFollowUp): string {
    return this.studentNames().get(followUp.studentId) || 'Student';
  }

  isPublished(course: IReportCourseRow): boolean {
    return course.status === 'published';
  }

  exportCsv(): void {
    const courses = this.report()?.courses ?? [];
    const subject = this.view() === 'impersonating' ? this.viewedName() : 'courses';
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`report-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}.csv`, [
      ['Course', 'Status', 'Enrolled', 'Certificates', 'Quizzes', 'Attempts', 'Avg score %', 'Pass rate %'],
      ...courses.map((c) => [
        c.courseTitle || 'Untitled course',
        c.status ?? '',
        c.enrolledCount,
        c.certificatesIssued,
        c.assessmentCount,
        c.gradedAttempts,
        c.gradedAttempts ? c.avgScorePercent : '',
        c.gradedAttempts ? c.passRatePercent : '',
      ]),
    ]);
  }

  private async loadNames(): Promise<void> {
    const orgId = this.session.organizationId() || this.commonService.loginedUserInfo?.organization_id || '';
    if (!orgId) return;
    try {
      const [teachers, students] = await Promise.all([
        this.rosterDisplay.loadTeachers(orgId, ''),
        this.rosterDisplay.loadStudents(orgId, ''),
      ]);
      this.teacherNames.set(new Map(teachers.map((u) => [u.id, displayName(u) || u.email || ''])));
      this.studentNames.set(new Map(students.map((u) => [u.id, displayName(u) || u.email || ''])));
    } catch {
      /* names are a nicety; the report still renders */
    }
  }
}
