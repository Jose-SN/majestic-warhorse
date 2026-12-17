import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { ICertificateTemplate } from '@shared-services/api-service/certificates-api.service';
import { CertificatesFacade } from '@shared-services/store/certificates/certificates.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';

@Component({
  selector: 'app-certificate-template-manager',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './certificate-template-manager.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateTemplateManagerComponent implements OnInit {
  private readonly session = inject(SessionFacade);
  private readonly certificates = inject(CertificatesFacade);
  private readonly common = inject(CommonService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  draft: ICertificateTemplate | null = null;

  ngOnInit(): void {
    const orgId = this.session.organizationId() || '';
    if (!orgId) {
      this.loading.set(false);
      return;
    }
    this.certificates.template(orgId).subscribe({
      next: (t) => {
        this.draft = { ...t, organization_id: orgId };
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  save(): void {
    if (!this.draft?.organization_id || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.certificates.saveTemplate(this.draft).subscribe({
      next: (saved) => {
        this.draft = saved;
        this.saving.set(false);
        this.common.openToaster({
          message: 'Certificate template saved',
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
      },
      error: (err) => {
        this.saving.set(false);
        this.common.openToaster({
          message: (err as { message?: string })?.message || 'Could not save template',
          messageType: TOASTER_MESSAGE_TYPE.ERROR,
        });
      },
    });
  }
}