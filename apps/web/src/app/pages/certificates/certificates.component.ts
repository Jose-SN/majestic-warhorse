import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { CertificatesFacade } from '@shared-services/store/certificates/certificates.facade';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { ICertificate } from '@shared-services/api-service/certificates-api.service';
import { printCertificate } from '@web-app/shared/certificates/print-certificate';
import { DASHBOARD_NAV_ROUTES } from '@web-app/pages/dashboard/dashboard-routes.config';
import { displayName, plural } from '../learning-shared/person.utils';
import { formatDate } from '../learning-shared/teaching.utils';

/** One issued certificate, whoever holds it. */
interface WalletRow {
  id: string;
  courseId: string;
  courseTitle: string;
  serial: string;
  issuedAt?: string;
  /** Holder, set for organization rows. */
  studentId?: string;
  /** Awarded by an org admin rather than earned through the completion rules. */
  manual: boolean;
}

/** A course the learner is enrolled in that has no certificate yet. */
interface PendingRow {
  courseId: string;
  title: string;
  percent: number;
  lessonsLeft: number;
  /** Finished, so the certificate can be claimed from the course page. */
  ready: boolean;
}

interface Tile {
  icon: string;
  value: string;
  label: string;
  tone: string;
}

const FALLBACK_ISSUER = 'PetaxAI Learning';

/**
 * Certificate wallet. A learner sees the certificates they earned, a printable
 * preview and the courses still to finish. An organization sees every
 * certificate issued for its courses and can award one to a student on its
 * roster; the server checks the roster and the course.
 */
@Component({
  selector: 'app-certificates',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './certificates.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificatesComponent implements OnInit {
  private readonly facade = inject(CertificatesFacade);
  private readonly historyFacade = inject(LearningHistoryFacade);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly isOrganization = this.commonService.loginedUserInfo?.role === 'organization';
  readonly formatDate = formatDate;

  private readonly mine = toSignal(this.facade.certificates$, { initialValue: [] as ICertificate[] });
  private readonly issued = toSignal(this.facade.orgCertificates$, { initialValue: [] as ICertificate[] });
  private readonly history = toSignal(this.historyFacade.history$, { initialValue: null });
  readonly orgCourses = toSignal(this.facade.orgCourses$, { initialValue: [] as { id: string; title: string }[] });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly saving = toSignal(this.facade.saving$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  private readonly studentNames = signal<Map<string, string>>(new Map());
  readonly students = computed(() =>
    [...this.studentNames()].map(([id, name]) => ({ id, name: name || 'Student' }))
  );

  readonly selectedId = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly awardError = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly copied = signal(false);

  /** The newest day a certificate can be dated: today, in UTC like the server. */
  readonly maxDate = new Date().toISOString().slice(0, 10);

  readonly form = this.fb.group({
    studentId: ['', Validators.required],
    courseId: ['', Validators.required],
    issuedAt: [''],
  });

  readonly rows = computed<WalletRow[]>(() =>
    (this.isOrganization ? this.issued() : this.mine()).map((c) => ({
      id: c.id,
      courseId: c.courseId,
      courseTitle: c.courseTitle || 'Course',
      serial: c.serial,
      issuedAt: c.issuedAt,
      studentId: this.isOrganization ? c.userId : undefined,
      manual: !!c.issuedBy,
    }))
  );

  readonly selected = computed(() => {
    const rows = this.rows();
    return rows.find((r) => r.id === this.selectedId()) ?? rows[0] ?? null;
  });

  readonly selectedRowId = computed(() => this.selected()?.id ?? null);

  readonly pending = computed<PendingRow[]>(() => {
    if (this.isOrganization) return [];
    const certified = new Set(this.rows().map((r) => r.courseId));
    return (this.history()?.courses ?? [])
      .filter((c) => !certified.has(c.courseId))
      .map((c) => ({
        courseId: c.courseId,
        title: c.courseTitle || 'Course',
        percent: c.completionPercent,
        lessonsLeft: Math.max(c.totalLessons - c.completedLessons, 0),
        ready: c.completed,
      }));
  });

  readonly tiles = computed<Tile[]>(() => {
    const rows = this.rows();
    const latest = rows[0]?.issuedAt ? formatDate(rows[0].issuedAt) : '';
    if (this.isOrganization) {
      const holders = new Set(rows.map((r) => r.studentId)).size;
      return [
        { icon: 'verified', value: `${rows.length} issued`, label: 'Certificates issued', tone: 'bg-ink text-highlight' },
        { icon: 'groups', value: plural(holders, 'student'), label: 'Students certified', tone: 'bg-highlight-soft' },
        { icon: 'edit_document', value: `${rows.filter((r) => r.manual).length} by hand`, label: 'Awarded by your team', tone: 'bg-cat-green-soft text-cat-green-fg' },
      ];
    }
    return [
      { icon: 'verified', value: `${rows.length} verified`, label: 'Active credentials', tone: 'bg-ink text-highlight' },
      { icon: 'trending_up', value: `${this.pending().filter((p) => !p.ready).length} in progress`, label: 'Courses underway', tone: 'bg-highlight-soft' },
      { icon: 'event', value: latest || 'None yet', label: 'Latest issued', tone: 'bg-cat-green-soft text-cat-green-fg' },
    ];
  });

  readonly issuer = computed(() => this.session.activeOrganizationName() || FALLBACK_ISSUER);

  ngOnInit(): void {
    if (this.isOrganization) {
      this.facade.loadOrg();
      void this.loadStudentNames();
      return;
    }
    const userId = this.commonService.loginedUserInfo?.id;
    if (userId) {
      this.facade.loadMine(userId);
      this.historyFacade.load(userId);
    }
  }

  /** Who holds a row: the signed-in learner, or the student named in an org row. */
  holderName(row: WalletRow): string {
    if (!this.isOrganization) {
      const info = this.commonService.loginedUserInfo;
      return info?.name || info?.email || 'Learner';
    }
    return (row.studentId && this.studentNames().get(row.studentId)) || 'Student';
  }

  preview(row: WalletRow): void {
    this.selectedId.set(row.id);
  }

  print(row: WalletRow): void {
    printCertificate({
      learner: this.holderName(row),
      courseTitle: row.courseTitle,
      serial: row.serial,
      issuedAt: row.issuedAt,
    });
  }

  async copySerial(row: WalletRow): Promise<void> {
    try {
      await navigator.clipboard.writeText(row.serial);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      /* clipboard blocked: the serial is still on screen */
    }
  }

  toggleForm(): void {
    this.awardError.set(null);
    this.showForm.update((open) => !open);
  }

  award(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { studentId, courseId, issuedAt } = this.form.getRawValue();
    this.awardError.set(null);
    this.notice.set(null);
    this.facade
      .award(studentId, courseId, issuedAt || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (certificate) => {
          this.notice.set(`Certificate awarded to ${this.studentNames().get(studentId) || 'the student'}.`);
          this.selectedId.set(certificate.id);
          this.form.reset();
          this.showForm.set(false);
        },
        error: (err: { message?: string }) =>
          this.awardError.set(err?.message || 'The certificate could not be awarded.'),
      });
  }

  private async loadStudentNames(): Promise<void> {
    const orgId = this.session.organizationId();
    if (!orgId) return;
    try {
      const students = await this.rosterDisplay.loadStudents(orgId, '');
      this.studentNames.set(new Map(students.map((user) => [user.id, displayName(user) || user.email || ''])));
    } catch {
      /* the form needs the roster; the ledger still renders with generic names */
    }
  }
}
