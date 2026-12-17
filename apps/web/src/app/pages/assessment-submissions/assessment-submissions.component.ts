import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AssessmentsFacade } from '@shared-services/store/assessments/assessments.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import {
  IAssessmentSubmissions,
  IStaffAttemptDetail,
  ISubmissionAttempt,
  ISubmissionStudent,
} from '@shared-services/api-service/assessments-api.service';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { initials, plural } from '../learning-shared/person.utils';
import { loadRosterNames } from '../learning-shared/roster-names';
import { answerText, attemptLabel, percent } from '../learning-shared/assessment-display';

export const FEEDBACK_MAX_LENGTH = 2000;

/**
 * Submissions and responses for one assessment, for the organization and for
 * the teacher who owns the course. The left column lists students with their
 * latest score; picking one opens the question-by-question responses with the
 * answer key and a note the student sees on their own history. Access is
 * enforced by the server (organization member or the course's teacher).
 */
@Component({
  selector: 'app-assessment-submissions',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './assessment-submissions.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssessmentSubmissionsComponent implements OnInit {
  private readonly facade = inject(AssessmentsFacade);
  private readonly session = inject(SessionFacade);
  private readonly commonService = inject(CommonService);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly initials = initials;
  readonly percent = percent;
  readonly attemptLabel = attemptLabel;
  readonly answerText = answerText;
  readonly maxLength = FEEDBACK_MAX_LENGTH;

  readonly data = signal<IAssessmentSubmissions | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly selectedStudentId = signal<string | null>(null);
  readonly selectedAttemptId = signal<string | null>(null);
  readonly detail = signal<IStaffAttemptDetail | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);

  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly note = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(FEEDBACK_MAX_LENGTH)],
  });

  private readonly teacherNames = signal<Map<string, string>>(new Map());
  private readonly studentNames = signal<Map<string, string>>(new Map());

  readonly students = computed(() => this.data()?.students ?? []);
  readonly selectedStudent = computed(
    () => this.students().find((s) => s.userId === this.selectedStudentId()) ?? null
  );
  readonly teacherLabel = computed(() => {
    const creator = this.data()?.assessment.courseCreatedBy;
    return (creator && this.teacherNames().get(creator)) || '';
  });
  readonly correctCount = computed(() => this.detail()?.results.filter((r) => r.isCorrect).length ?? 0);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('assessmentId');
      if (id) this.load(id);
    });
    void this.loadNames();
  }

  studentName(userId: string): string {
    return this.studentNames().get(userId) || 'Student';
  }

  latest(student: ISubmissionStudent): ISubmissionAttempt {
    return student.attempts[student.attempts.length - 1];
  }

  /** "2 attempts · Prev: 75% → Latest: 92%" / "1 attempt · Below pass mark". */
  summary(student: ISubmissionStudent): string {
    const attempts = student.attempts;
    const last = this.latest(student);
    if (attempts.length > 1) {
      return `${plural(attempts.length, 'attempt')} · Prev: ${percent(attempts[attempts.length - 2].scorePercent)} → Latest: ${percent(last.scorePercent)}`;
    }
    return `${plural(1, 'attempt')}${last.passed === false ? ' · Below pass mark' : ''}`;
  }

  selectStudent(student: ISubmissionStudent): void {
    this.selectedStudentId.set(student.userId);
    this.selectAttempt(this.latest(student).id);
  }

  selectAttempt(attemptId: string): void {
    this.selectedAttemptId.set(attemptId);
    this.detail.set(null);
    this.detailError.set(null);
    this.saved.set(false);
    this.saveError.set(null);
    this.note.reset('');
    this.detailLoading.set(true);
    this.facade
      .attemptDetail(attemptId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          // Ignore a slow answer for an attempt the user has already moved off.
          if (this.selectedAttemptId() !== attemptId) return;
          this.detail.set(detail);
          this.note.setValue(detail.feedback?.note ?? '');
          this.detailLoading.set(false);
        },
        error: (err) => {
          if (this.selectedAttemptId() !== attemptId) return;
          this.detailLoading.set(false);
          this.detailError.set(err?.message ?? 'Could not load this attempt.');
        },
      });
  }

  saveFeedback(): void {
    const attemptId = this.selectedAttemptId();
    if (!attemptId || this.note.invalid || this.saving()) return;
    this.saving.set(true);
    this.saved.set(false);
    this.saveError.set(null);
    this.facade
      .saveFeedback(attemptId, this.note.value.trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (feedback) => {
          this.saving.set(false);
          if (this.selectedAttemptId() !== attemptId) return;
          this.detail.update((d) => (d ? { ...d, feedback } : d));
          this.note.setValue(feedback.note);
          this.saved.set(true);
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(err?.message ?? 'Could not save feedback.');
        },
      });
  }

  private load(assessmentId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.data.set(null);
    this.selectedStudentId.set(null);
    this.selectedAttemptId.set(null);
    this.detail.set(null);
    this.facade
      .submissions(assessmentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.data.set(data);
          this.loading.set(false);
          if (data.students.length) this.selectStudent(data.students[0]);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(err?.message ?? 'Could not load submissions.');
        },
      });
  }

  private async loadNames(): Promise<void> {
    const orgId = this.session.organizationId() || this.commonService.loginedUserInfo?.organization_id || '';
    const names = await loadRosterNames(this.rosterDisplay, orgId);
    this.teacherNames.set(names.teachers);
    this.studentNames.set(names.students);
  }
}
