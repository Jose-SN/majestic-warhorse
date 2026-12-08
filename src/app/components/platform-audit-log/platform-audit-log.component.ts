import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { AuditApiService, AuditLogRow } from 'src/app/services/api-service/audit-api.service';

@Component({
  selector: 'app-platform-audit-log',
  standalone: true,
  templateUrl: './platform-audit-log.component.html',
  styleUrl: './platform-audit-log.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformAuditLogComponent implements OnInit {
  private readonly session = inject(SessionFacade);
  private readonly api = inject(AuditApiService);

  readonly loading = signal(true);
  readonly rows = signal<AuditLogRow[]>([]);

  ngOnInit(): void {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.api.list(orgId, 50).subscribe({
      next: (list) => {
        this.rows.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}