import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReportingFacade } from '@shared-services/store/reporting/reporting.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { IReportAssessmentRow } from '@shared-services/api-service/reporting-api.service';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { plural } from '@web-app/pages/learning-shared/person.utils';
import { loadRosterNames } from '@web-app/pages/learning-shared/roster-names';
import { MyAssessmentsComponent } from './my-assessments.component';

type StatusFilter = 'all' | 'published' | 'draft';

interface Kpi {
  label: string;
  value: string;
  hint: string;
  hintTone?: 'good';
}

const ALL_TEACHERS = 'all';

/**
 * Assessments landing page. Staff see every quiz and exam in scope (an
 * organization: the whole organization, narrowed to one teacher with the
 * perspective switcher; a teacher: their own courses) and open one to inspect
 * submissions. Students get their own assessments and attempt history instead.
 * Scope is decided by the server from the JWT.
 */
@Component({
  selector: 'app-assessments-overview',
  imports: [RouterLink, MyAssessmentsComponent],
  templateUrl: './assessments-overview.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentsOverviewComponent implements OnInit {
  private readonly facade = inject(ReportingFacade);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly rosterDisplay = inject(RosterDisplayService);

  readonly routes = DASHBOARD_NAV_ROUTES;

  private readonly role = this.commonService.loginedUserInfo?.role ?? '';
  readonly isOrganization = this.role === 'organization';
  readonly isStaff = this.isOrganization || this.role === 'teacher';

  readonly rows = toSignal(this.facade.assessments$, { initialValue: null });
  readonly loading = toSignal(this.facade.assessmentsLoading$, { initialValue: false });
  readonly error = toSignal(this.facade.assessmentsError$, { initialValue: null });

  readonly statusFilter = signal<StatusFilter>('all');
  readonly search = signal('');
  readonly teacherFilter = signal(ALL_TEACHERS);
  private readonly teacherNames = signal<Map<string, string>>(new Map());

  readonly teacherOptions = computed(() =>
    [...this.teacherNames()].map(([id, name]) => ({ id, name: name || 'Teacher' }))
  );

  /** Rows the perspective switcher currently shows (everything, or one teacher's courses). */
  readonly scoped = computed<IReportAssessmentRow[]>(() => {
    const teacher = this.teacherFilter();
    const rows = this.rows() ?? [];
    return teacher === ALL_TEACHERS ? rows : rows.filter((row) => row.courseCreatedBy === teacher);
  });

  readonly perspective = computed(() => {
    const teacher = this.teacherFilter();
    if (teacher === ALL_TEACHERS) {
      const count = this.teacherNames().size;
      return `Viewing all organization assessments${count ? ` (${plural(count, 'teacher')})` : ''}`;
    }
    return `Impersonating teacher: ${this.teacherNames().get(teacher) || 'Teacher'}`;
  });

  readonly filtered = computed<IReportAssessmentRow[]>(() => {
    const status = this.statusFilter();
    const term = this.search().trim().toLowerCase();
    return this.scoped().filter(
      (row) =>
        (status === 'all' || (status === 'published' ? row.status === 'published' : row.status !== 'published')) &&
        (!term ||
          row.title.toLowerCase().includes(term) ||
          (row.courseTitle ?? '').toLowerCase().includes(term) ||
          this.teacherName(row).toLowerCase().includes(term))
    );
  });

  readonly counts = computed(() => {
    const rows = this.scoped();
    const published = rows.filter((r) => r.status === 'published').length;
    return { all: rows.length, published, draft: rows.length - published };
  });

  readonly kpis = computed<Kpi[]>(() => {
    const rows = this.scoped();
    const published = this.counts().published;
    const courses = new Set(rows.map((r) => r.courseId)).size;
    const attempts = rows.reduce((n, r) => n + r.gradedAttempts, 0);
    const passed = rows.reduce((n, r) => n + (r.passRatePercent * r.gradedAttempts) / 100, 0);
    const attempted = rows.filter((r) => r.gradedAttempts > 0).length;
    return [
      { label: 'Assessments', value: String(rows.length), hint: `Across ${plural(courses, 'course')}` },
      {
        label: 'Published',
        value: String(published),
        hint: rows.length > published ? `${plural(rows.length - published, 'draft')} not live` : 'All published',
        hintTone: rows.length > published ? undefined : 'good',
      },
      { label: 'Graded attempts', value: attempts.toLocaleString('en'), hint: `${attempted} of ${rows.length} attempted` },
      {
        label: 'Avg pass rate',
        value: attempts ? `${Math.round((passed / attempts) * 1000) / 10}%` : '—',
        hint: attempts ? 'Share of attempts passed' : 'No attempts yet',
      },
    ];
  });

  ngOnInit(): void {
    if (!this.isStaff) return;
    this.facade.loadAssessments();
    if (this.isOrganization) {
      void this.loadNames();
    }
  }

  setStatusFilter(value: StatusFilter): void {
    this.statusFilter.set(value);
  }

  setTeacher(value: string): void {
    this.teacherFilter.set(value || ALL_TEACHERS);
  }

  teacherName(row: IReportAssessmentRow): string {
    return (row.courseCreatedBy && this.teacherNames().get(row.courseCreatedBy)) || '';
  }

  /** "Timed quiz · 20 min · 70% pass" / "Untimed quiz · 70% pass". */
  typeLine(row: IReportAssessmentRow): string {
    const timing = row.timeLimitSeconds ? `Timed quiz · ${Math.max(1, Math.round(row.timeLimitSeconds / 60))} min` : 'Untimed quiz';
    return `${timing} · ${row.passMarkPercent}% pass`;
  }

  isPublished(row: IReportAssessmentRow): boolean {
    return row.status === 'published';
  }

  private async loadNames(): Promise<void> {
    const orgId = this.session.organizationId() || this.commonService.loginedUserInfo?.organization_id || '';
    this.teacherNames.set((await loadRosterNames(this.rosterDisplay, orgId)).teachers);
  }
}
