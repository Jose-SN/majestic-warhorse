import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ReportingFacade } from 'src/app/store/reporting/reporting.facade';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { CommonService } from 'src/app/shared/services/common.service';

/**
 * Instructor/admin course performance report: a summary row plus a per-course
 * table (enrolments, certificates, assessment attempts, average score, pass
 * rate). Read-only; scope is derived from the signed-in role — an organization
 * admin sees the whole org, an instructor sees the courses they created.
 */
@Component({
  selector: 'app-reports',
  imports: [CommonModule, RouterModule],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsComponent implements OnInit {
  private readonly facade = inject(ReportingFacade);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);

  readonly report = toSignal(this.facade.report$, { initialValue: null });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  ngOnInit(): void {
    const info = this.commonService.loginedUserInfo;
    const role = info?.role ?? '';
    const organizationId = this.session.organizationId() || info?.organization_id || '';

    if (role === 'organization') {
      this.facade.load(organizationId || undefined, undefined);
    } else {
      // Instructor: only the courses they created.
      this.facade.load(undefined, info?.id);
    }
  }
}
