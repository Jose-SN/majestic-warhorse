import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { CertificatesFacade } from 'src/app/store/certificates/certificates.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { ICertificate } from 'src/app/services/api-service/certificates-api.service';
import { printCertificate } from 'src/app/shared/certificates/print-certificate';
import { DASHBOARD_NAV_ROUTES } from 'src/app/pages/dashboard/dashboard-routes.config';

/**
 * The learner's earned certificates: course, issue date and serial, with a
 * printable view (print or save as PDF). Organization accounts are pointed to
 * the certificate template settings instead.
 */
@Component({
  selector: 'app-certificates',
  imports: [DatePipe, RouterLink],
  templateUrl: './certificates.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificatesComponent implements OnInit {
  private readonly facade = inject(CertificatesFacade);
  private readonly commonService = inject(CommonService);

  readonly certificates = toSignal(this.facade.certificates$, { initialValue: [] as ICertificate[] });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  readonly isOrganization = this.commonService.loginedUserInfo?.role === 'organization';
  readonly count = computed(() => this.certificates().length);
  readonly routes = DASHBOARD_NAV_ROUTES;

  ngOnInit(): void {
    const userId = this.commonService.loginedUserInfo?.id;
    if (!this.isOrganization && userId) {
      this.facade.loadMine(userId);
    }
  }

  print(certificate: ICertificate): void {
    const info = this.commonService.loginedUserInfo;
    printCertificate({
      learner: info?.name || info?.email || 'Learner',
      courseTitle: certificate.courseTitle || '',
      serial: certificate.serial,
      issuedAt: certificate.issuedAt,
    });
  }
}
