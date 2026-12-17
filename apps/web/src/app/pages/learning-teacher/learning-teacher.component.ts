import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { LearningHistoryFacade } from '@shared-services/store/learning-history/learning-history.facade';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { RosterDisplayService } from '@shared-services/api-service/roster-display.service';
import { ILearningCourseProgress } from '@shared-services/api-service/learning-history-api.service';
import { DASHBOARD_NAV_ROUTES } from '../dashboard/dashboard-routes.config';
import { LearningKpiComponent } from '../learning-shared/learning-kpi.component';
import { displayName, initials, plural } from '../learning-shared/person.utils';
import { courseSummary, isUpcoming, sessionChip, sessionMeta } from '../learning-shared/teaching.utils';

type TeacherTab = 'history' | 'student';

/** Average score below this marks a previewed student as at risk. */
const AT_RISK_BELOW = 60;

/**
 * Teacher dashboard.
 *
 * - `/insights/teachers`: the signed-in teacher's own dashboard.
 * - `/insights/teachers/:teacherId`: any teacher in the organization,
 *   for an org admin.
 *
 * "Teacher dashboard" shows live classes and courses. "Student's perspective"
 * previews one of the teacher's students (assigned or enrolled), limited to the
 * teacher's courses. "My learning history" opens the teacher's own history as a
 * learner. The server enforces who may read what.
 */
@Component({
  selector: 'app-learning-teacher',
  imports: [RouterModule, LearningKpiComponent],
  templateUrl: './learning-teacher.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningTeacherComponent implements OnInit {
  private readonly facade = inject(LearningHistoryFacade);
  private readonly commonService = inject(CommonService);
  private readonly session = inject(SessionFacade);
  private readonly rosterDisplay = inject(RosterDisplayService);
  private readonly route = inject(ActivatedRoute);

  readonly routes = DASHBOARD_NAV_ROUTES;
  readonly initials = initials;
  readonly sessionMeta = sessionMeta;
  readonly sessionChip = sessionChip;
  readonly courseSummary = courseSummary;

  readonly roster = toSignal(this.facade.roster$, { initialValue: null });
  readonly loading = toSignal(this.facade.rosterLoading$, { initialValue: false });
  readonly error = toSignal(this.facade.rosterError$, { initialValue: null });
  readonly history = toSignal(this.facade.history$, { initialValue: null });
  readonly historyLoading = toSignal(this.facade.loading$, { initialValue: false });
  readonly historyError = toSignal(this.facade.error$, { initialValue: null });

  readonly teacherId = signal<string | null>(null);
  readonly tab = signal<TeacherTab>('history');
  readonly selectedStudentId = signal<string | null>(null);
  readonly isOrganization = this.commonService.loginedUserInfo?.role === 'organization';
  private readonly studentNames = signal<Map<string, string>>(new Map());
  private readonly teacherName = signal('');

  /** Who the page is about: "My teaching dashboard" or "{Name} · Instructor". */
  readonly heading = computed(() => {
    if (!this.isOrganization) return 'My teaching dashboard';
    const name = this.teacherName();
    return name ? `${name} · Instructor` : 'Teacher dashboard';
  });

  readonly upcomingSessions = computed(
    () => this.roster()?.teaching.sessions.filter(isUpcoming).length ?? 0
  );

  readonly totalChapters = computed(
    () => this.roster()?.teaching.courses.reduce((n, c) => n + c.chapters, 0) ?? 0
  );

  readonly selectedStudentName = computed(() => {
    const id = this.selectedStudentId();
    return id ? this.studentNames().get(id) || 'Student' : '';
  });

  /** Mean completion over the previewed student's courses. */
  readonly previewProgress = computed(() => {
    const courses = this.history()?.courses ?? [];
    return courses.length
      ? Math.round(courses.reduce((n, c) => n + c.completionPercent, 0) / courses.length)
      : 0;
  });

  readonly previewStanding = computed(() => {
    const stats = this.history()?.stats;
    if (!stats) return null;
    if (stats.assessmentsTaken > 0 && stats.averageScorePercent < AT_RISK_BELOW) {
      return { label: 'At risk', tone: 'bg-live-soft text-live-strong' };
    }
    return stats.coursesEnrolled === 0
      ? { label: 'Not enrolled yet', tone: 'bg-surface-alt text-content-muted' }
      : { label: 'On track for completion', tone: 'bg-cat-green-soft text-cat-green-fg' };
  });

  ngOnInit(): void {
    const teacherId =
      this.route.snapshot.paramMap.get('teacherId') || this.commonService.loginedUserInfo?.id;
    if (!teacherId) return;
    this.teacherId.set(teacherId);
    this.facade.loadRoster(teacherId);
    void this.loadNames(teacherId);
  }

  /** Open the student's perspective on one student (the first, when none is given). */
  previewStudent(studentId?: string): void {
    const id = studentId ?? this.selectedStudentId() ?? this.roster()?.students[0]?.studentId;
    this.tab.set('student');
    if (!id) return;
    this.selectedStudentId.set(id);
    this.facade.load(id);
  }

  studentName(studentId: string): string {
    return this.studentNames().get(studentId) || 'Student';
  }

  lessonProgress(course: ILearningCourseProgress): string {
    return `${course.completedLessons} of ${plural(course.totalLessons, 'lesson')} · ${course.completionPercent}% complete`;
  }

  private async loadNames(teacherId: string): Promise<void> {
    const orgId = this.session.organizationId();
    if (!orgId) return;
    try {
      const [students, teachers] = await Promise.all([
        this.rosterDisplay.loadStudents(orgId, ''),
        this.isOrganization ? this.rosterDisplay.loadTeachers(orgId, '') : Promise.resolve([]),
      ]);
      this.studentNames.set(new Map(students.map((user) => [user.id, displayName(user)])));
      const teacher = teachers.find((user) => user.id === teacherId);
      if (teacher) this.teacherName.set(displayName(teacher));
    } catch {
      /* names are a nicety; the dashboard still renders */
    }
  }
}
