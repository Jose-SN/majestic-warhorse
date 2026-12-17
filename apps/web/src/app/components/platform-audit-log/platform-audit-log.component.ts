import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { SessionFacade } from '@web-app/store/session/session.facade';
import { AuditLogRow } from '@web-app/services/api-service/audit-api.service';
import { AuditFacade } from '@web-app/store/audit/audit.facade';

@Component({
  selector: 'app-platform-audit-log',
  standalone: true,
  templateUrl: './platform-audit-log.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformAuditLogComponent implements OnInit {
  private readonly session = inject(SessionFacade);
  private readonly audit = inject(AuditFacade);

  readonly loading = signal(true);
  readonly rows = signal<AuditLogRow[]>([]);

  ngOnInit(): void {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.audit.logs(orgId, 50).subscribe({
      next: (list) => {
        this.rows.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}