import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import {
  ILearningAssessmentAttempt,
  ILearningTimelineEvent,
} from '@shared-services/api-service/learning-history-api.service';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';

/**
 * A learner's dashboard: enrolled courses with completion, assessment attempts,
 * certificates and an activity feed.
 *
 * - `/insights`: the signed-in learner's own history. Teachers are sent
 *   to `/insights/teachers` and organisations to
 *   `/insights/organization`.
 * - `/insights/me`: a teacher's or organisation's own learner history.
 * - `/insights/students/:studentId`: a student viewed by their teacher
 *   (the server limits it to that teacher's courses) or their organisation.
 */
@Component({
  selector: 'app-learning-history',
  imports: [RouterModule],
  templateUrl: './learning-history.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningHistoryComponent implements OnInit {
  private readonly facade = inject(LearningHistoryFacade);
  private readonly commonService = inject(CommonService);
  private readonly session = inject(SessionFacade);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly history = toSignal(this.facade.history$, { initialValue: null });
  readonly loading = toSignal(this.facade.loading$, { initialValue: false });
  readonly error = toSignal(this.facade.error$, { initialValue: null });

  /** Set when someone else's history is shown. */
  readonly studentId = signal<string | null>(null);
  readonly studentName = signal('');
  /** Roster to return to (`?teacher=`), when opened from one. */
  readonly backTeacherId = signal<string | null>(null);
  /** A teacher or organization opened their own learner history. */
  readonly ownAsStaff = signal(false);

  ngOnInit(): void {
    const params = this.route.snapshot.paramMap;
    const studentId = params.get('studentId');
    const selfId = this.commonService.loginedUserInfo?.id;
    const role = this.commonService.loginedUserInfo?.role;

    if (!studentId) {
      if (this.route.snapshot.data['own'] === true) {
        // Staff reading their own history as a learner (`/insights/me`).
        this.ownAsStaff.set(role === 'organization' || role === 'teacher');
        if (selfId) this.facade.load(selfId);
        return;
      }
      if (role === 'organization') {
        void this.router.navigate([this.routes.learningHistory, 'organization'], { replaceUrl: true });
        return;
      }
      if (role === 'teacher') {
        void this.router.navigate([this.routes.learningHistory, 'teachers'], { replaceUrl: true });
        return;
      }
      if (selfId) {
        this.facade.load(selfId);
      }
      return;
    }

    this.studentId.set(studentId);
    this.backTeacherId.set(this.route.snapshot.queryParamMap.get('teacher'));
    this.facade.load(studentId);
    void this.resolveStudentName(studentId);
  }

  get isViewingOther(): boolean {
    return !!this.studentId();
  }

  /** Whether to offer a way back: viewing a student, or staff viewing their own history. */
  get showBack(): boolean {
    return this.isViewingOther || this.ownAsStaff();
  }

  get backLink(): string[] {
    const teacherId = this.backTeacherId();
    return teacherId
      ? [this.routes.learningHistory, 'teachers', teacherId]
      : [this.routes.learningHistory];
  }

  attemptChip(attempt: ILearningAssessmentAttempt): { label: string; tone: string } {
    if (attempt.scorePercent === null) {
      return { label: this.capitalize(attempt.status || 'In progress'), tone: 'bg-surface text-content-muted' };
    }
    if (attempt.passed) {
      return { label: `${attempt.scorePercent}% · Passed`, tone: 'bg-cat-green-soft text-cat-green-fg' };
    }
    return { label: `${attempt.scorePercent}% · Review`, tone: 'bg-highlight-soft text-content' };
  }

  attemptMeta(attempt: ILearningAssessmentAttempt): string {
    return [this.formatDate(attempt.submittedAt || attempt.startedAt), attempt.courseTitle]
      .filter((part) => !!part)
      .join(' · ');
  }

  timelineDot(type:ILearningTimelineEvent['type']): string {
    switch (type) {
      case 'assessment':
        return 'bg-cat-green';
      case 'certificate':
        return 'bg-highlight';
      default:
        return 'bg-ink';
    }
  }

  formatDate(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  }

  formatDateTime(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }

  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
  }

  private async resolveStudentName(studentId: string): Promise<void> {
    const orgId = this.session.organizationId() || '';
    if (!orgId) return;
    try {
      const students = await this.rosterDisplay.loadStudents(orgId, '');
      const match = students.find((s) => s.id === studentId);
      const name = match
        ? `${match.firstName || match.first_name || ''} ${match.lastName || match.last_name || ''}`.trim() ||
          match.name ||
          ''
        : '';
      this.studentName.set(name);
    } catch {
      this.studentName.set('');
    }
  }
}
