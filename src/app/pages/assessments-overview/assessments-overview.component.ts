import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReportingFacade } from 'src/app/store/reporting/reporting.facade';
import { IReportAssessmentRow } from 'src/app/services/api-service/reporting-api.service';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';

type StatusFilter = 'all' | 'published' | 'draft';

/**
 * Assessment management across courses (org admin: whole organization;
 * instructor: their own courses). Lists every assessment with status, size and
 * graded-attempt performance, linking to the course's Quizzes tab (build/edit)
 * and Answers tab (grading). Scope is decided by the server from the JWT.
 */
@Component({
  selector: 'app-assessments-overview',
  imports: [RouterLink],
  templateUrl: './assessments-overview.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentsOverviewComponent implements OnInit {
  private readonly facade = inject(ReportingFacade);

  readonly rows = toSignal(this.facade.assessments$, { initialValue: null });
  readonly loading = toSignal(this.facade.assessmentsLoading$, { initialValue: false });
  readonly error = toSignal(this.facade.assessmentsError$, { initialValue: null });

  readonly statusFilter = signal<StatusFilter>('all');
  readonly search = signal('');

  readonly filtered = computed<IReportAssessmentRow[]>(() => {
    const status = this.statusFilter();
    const term = this.search().trim().toLowerCase();
    return (this.rows() ?? []).filter(
      (row) =>
        (status === 'all' || (status === 'published' ? row.status === 'published' : row.status !== 'published')) &&
        (!term ||
          row.title.toLowerCase().includes(term) ||
          (row.courseTitle ?? '').toLowerCase().includes(term))
    );
  });

  readonly totals = computed(() => {
    const rows = this.rows() ?? [];
    return {
      total: rows.length,
      published: rows.filter((r) => r.status === 'published').length,
      attempts: rows.reduce((n, r) => n + r.gradedAttempts, 0),
    };
  });

  readonly courseLink = DASHBOARD_NAV_ROUTES.courseDetailsFor;

  ngOnInit(): void {
    this.facade.loadAssessments();
  }

  setStatusFilter(value: string): void {
    this.statusFilter.set(value === 'published' || value === 'draft' ? value : 'all');
  }
}
