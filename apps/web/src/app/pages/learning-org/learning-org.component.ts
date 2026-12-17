import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { IOrgStudent, IOrgTeacher, ITeacherSession } from '@shared-services/api-service/learning-history-api.service';
import { courseSummary, isUpcoming, sessionChip, sessionMeta } from '../learning-shared/teaching.utils';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { LearningKpiComponent } from '../learning-shared/learning-kpi.component';
import { displayName, initials, plural } from '../learning-shared/person.utils';

type OrgTab = 'teachers' | 'students' | 'perspective';

/** Average score below this marks a student as needing support. */
const AT_RISK_BELOW = 60;
/** Average score at or above this reads as strong. */
const STRONG_FROM = 85;

/**
 * Organisation admin dashboard (`/insights/teachers`): how teachers and
 * students are doing across the organisation. Each teacher opens their own
 * dashboard (the teacher's perspective) and each student their full history.
 * A teacher landing here is sent to their own dashboard; the server enforces
 * that only org admins can read the overview.
 */
@Component({
  selector: 'app-learning-org',
  imports: [RouterModule, LearningKpiComponent],
  templateUrl: './learning-org.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningOrgComponent implements OnInit {
  private readonly facade = inject(LearningHistoryFacade);
  private readonly commonService = inject(CommonService);
  private readonly session = inject(SessionFacade);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly router = inject(Router);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly initials = initials;
  readonly overview = toSignal(this.facade.orgOverview$, { initialValue: null });
  readonly loading = toSignal(this.facade.orgOverviewLoading$, { initialValue: false });
  readonly error = toSignal(this.facade.orgOverviewError$, { initialValue: null });

  readonly roster = toSignal(this.facade.roster$, { initialValue: null });
  readonly rosterLoading = toSignal(this.facade.rosterLoading$, { initialValue: false });
  readonly rosterError = toSignal(this.facade.rosterError$, { initialValue: null });

  readonly tab = signal<OrgTab>('teachers');
  readonly selectedTeacherId = signal<string | null>(null);
  readonly sessionMeta = sessionMeta;
  readonly sessionChip = sessionChip;
  readonly courseSummary = courseSummary;
  private readonly teacherNames = signal<Map<string, string>>(new Map());
  private readonly studentNames = signal<Map<string, string>>(new Map());

  /** Sums shown in the side cards and KPI hints. */
  readonly totals = computed(() => {
    const o = this.overview();
    if (!o) return null;
    return {
      sessions: o.teachers.reduce((n, t) => n + t.sessionsHosted, 0),
      courses: o.teachers.reduce((n, t) => n + t.courses, 0),
      certificates: o.students.reduce((n, s) => n + s.certificates, 0),
      attempts: o.students.reduce((n, s) => n + s.attempts, 0),
      enrolled: o.students.filter((s) => s.coursesEnrolled > 0).length,
      notEnrolled: o.students.filter((s) => s.coursesEnrolled === 0).length,
    };
  });

  readonly glance = computed(() => {
    const t = this.totals();
    if (!t) return [];
    return [
      { label: 'Live sessions held', value: t.sessions },
      { label: 'Courses created', value: t.courses },
      { label: 'Certificates issued', value: t.certificates },
      { label: 'Students not enrolled', value: t.notEnrolled },
    ];
  });

  readonly atRiskCount = computed(
    () => this.overview()?.students.filter((s) => this.isAtRisk(s)).length ?? 0
  );

  /** Students by progress, for the spread card. */
  readonly progressBands = computed(() => {
    const students = this.overview()?.students ?? [];
    const total = students.length || 1;
    const band = (label: string, count: number, bar: string) => ({
      label,
      count,
      percent: Math.round((count / total) * 100),
      bar,
    });
    return [
      band('Not enrolled', students.filter((s) => s.coursesEnrolled === 0).length, 'bg-border'),
      band(
        'In progress',
        students.filter((s) => s.coursesEnrolled > 0 && s.averageCompletion < 100).length,
        'bg-highlight'
      ),
      band(
        'Completed',
        students.filter((s) => s.coursesEnrolled > 0 && s.averageCompletion >= 100).length,
        'bg-cat-green'
      ),
    ];
  });

  ngOnInit(): void {
    if (this.commonService.loginedUserInfo?.role !== 'organization') {
      // Only organisations see the overview; a teacher goes to their own dashboard.
      void this.router.navigate([this.routes.learningHistory, 'teachers'], { replaceUrl: true });
      return;
    }
    this.facade.loadOrgOverview();
    void this.loadNames();
  }

  /** Open the teacher's perspective on one teacher (the first, when none is given). */
  inspectTeacher(teacherId?: string): void {
    const id = teacherId ?? this.selectedTeacherId() ?? this.overview()?.teachers[0]?.teacherId;
    this.tab.set('perspective');
    if (!id) return;
    this.selectedTeacherId.set(id);
    this.facade.loadRoster(id);
  }

  teacherName(teacher: IOrgTeacher): string {
    return this.teacherNames().get(teacher.teacherId) || 'Teacher';
  }

  selectedTeacherName(): string {
    const id = this.selectedTeacherId();
    return (id && this.teacherNames().get(id)) || 'Teacher';
  }

  upcomingSessions(): ITeacherSession[] {
    return (this.roster()?.teaching.sessions ?? []).filter(isUpcoming);
  }

  studentName(student: IOrgStudent): string {
    return this.studentNames().get(student.studentId) || 'Student';
  }

  teacherSummary(teacher: IOrgTeacher): string {
    return `${plural(teacher.courses, 'course')} · ${plural(teacher.students, 'student')}`;
  }

  studentSummary(student: IOrgStudent): string {
    return `${plural(student.coursesEnrolled, 'course')} · ${student.averageCompletion}% complete · ${plural(student.certificates, 'certificate')}`;
  }

  isAtRisk(student: IOrgStudent): boolean {
    return student.averageScorePercent !== null && student.averageScorePercent < AT_RISK_BELOW;
  }

  studentStatus(student: IOrgStudent): { label: string; tone: string } {
    const score = student.averageScorePercent;
    if (score === null) {
      return student.coursesEnrolled > 0
        ? { label: `${student.averageCompletion}% complete`, tone: 'bg-surface-alt text-content' }
        : { label: 'Not enrolled', tone: 'bg-surface-alt text-content-muted' };
    }
    if (score < AT_RISK_BELOW) return { label: `${score}% · At risk`, tone: 'bg-live-soft text-live-strong' };
    const text = score >= STRONG_FROM ? 'Strong' : 'On track';
    return { label: `${score}% · ${text}`, tone: 'bg-cat-green-soft text-cat-green-fg' };
  }

  private async loadNames(): Promise<void> {
    const orgId = this.session.organizationId();
    if (!orgId) return;
    try {
      const [teachers, students] = await Promise.all([
        this.rosterDisplay.loadTeachers(orgId, ''),
        this.rosterDisplay.loadStudents(orgId, ''),
      ]);
      this.teacherNames.set(new Map(teachers.map((user) => [user.id, displayName(user)])));
      this.studentNames.set(new Map(students.map((user) => [user.id, displayName(user)])));
    } catch {
      /* names are a nicety; the dashboard still renders */
    }
  }
}
