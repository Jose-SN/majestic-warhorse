import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './auth.guard/guards/auth.guard';

/**
 * App shell (DashboardComponent) wraps authenticated pages at the root.
 * Overview lives at `/dashboard`; all other pages are flat (`/courses`, `/settings`, …).
 * Routes lazy-load their standalone components via `loadComponent` for code-splitting.
 */
const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'auth/callback',
    loadComponent: () => import('./pages/auth-callback/auth-callback.component').then((m) => m.AuthCallbackComponent),
  },
  {
    path: 'forgetpassword',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./pages/registration-page/registration-page.component').then((m) => m.RegistrationPageComponent),
  },
  {
    path: 'how-it-works',
    loadComponent: () =>
      import('./pages/how-it-works-page/how-it-works-page.component').then((m) => m.HowItWorksPageComponent),
  },
  {
    path: 'website',
    loadComponent: () => import('./pages/website-page/website-page.component').then((m) => m.WebsitePageComponent),
  },
  {
    // Outside the shell and the guard: a signed-out visitor's code is kept until they sign in.
    path: 'join/:code',
    loadComponent: () =>
      import('./pages/join-teacher/join-teacher.component').then((m) => m.JoinTeacherComponent),
  },
  {
    path: 'org-picker',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/org-picker/org-picker.component').then((m) => m.OrgPickerComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./components/dashboard-overview/dashboard-overview.component').then(
            (m) => m.DashboardOverviewComponent,
          ),
      },
      { path: 'overview', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'ai-mode',
        loadComponent: () => import('./pages/ai-mode/ai-mode.component').then((m) => m.AiModeComponent),
      },
      {
        path: 'course-overview',
        loadComponent: () =>
          import('./pages/course-overview/course-overview.component').then((m) => m.CourseOverviewComponent),
      },
      {
        path: 'courses',
        loadComponent: () => import('./pages/courses/courses.component').then((m) => m.CoursesComponent),
      },
      {
        path: 'course-upload',
        loadComponent: () =>
          import('./pages/course-upload/course-upload.component').then((m) => m.CourseUploadComponent),
      },
      {
        path: 'course-details/:id',
        loadComponent: () =>
          import('./pages/course-details/course-details.component').then((m) => m.CourseDetailsComponent),
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings-page/settings-page.component').then((m) => m.SettingsPageComponent),
      },
      {
        path: 'settings/:tab',
        loadComponent: () => import('./pages/settings-page/settings-page.component').then((m) => m.SettingsPageComponent),
      },
      {
        path: 'more',
        loadComponent: () => import('./pages/more-page/more-page.component').then((m) => m.MorePageComponent),
      },
      {
        path: 'design-tokens',
        loadComponent: () =>
          import('./pages/design-tokens/design-tokens.component').then((m) => m.DesignTokensComponent),
      },
      { path: 'account', redirectTo: 'settings/account', pathMatch: 'full' },
      { path: 'customize-app', redirectTo: 'settings/customize', pathMatch: 'full' },
      {
        path: 'pricing',
        loadComponent: () => import('./pages/pricing-page/pricing-page.component').then((m) => m.PricingPageComponent),
      },
      {
        path: 'library',
        loadComponent: () => import('./pages/library-page/library-page.component').then((m) => m.LibraryPageComponent),
      },
      {
        path: 'insights',
        loadComponent: () =>
          import('./pages/learning-history/learning-history.component').then((m) => m.LearningHistoryComponent),
      },
      {
        path: 'insights/me',
        data: { own: true },
        loadComponent: () =>
          import('./pages/learning-history/learning-history.component').then((m) => m.LearningHistoryComponent),
      },
      {
        path: 'insights/students/:studentId',
        loadComponent: () =>
          import('./pages/learning-history/learning-history.component').then((m) => m.LearningHistoryComponent),
      },
      {
        path: 'insights/organization',
        loadComponent: () => import('./pages/learning-org/learning-org.component').then((m) => m.LearningOrgComponent),
      },
      {
        path: 'insights/teachers',
        loadComponent: () =>
          import('./pages/learning-teacher/learning-teacher.component').then((m) => m.LearningTeacherComponent),
      },
      {
        path: 'insights/teachers/:teacherId',
        loadComponent: () =>
          import('./pages/learning-teacher/learning-teacher.component').then((m) => m.LearningTeacherComponent),
      },
      {
        path: 'learning-calendar',
        loadComponent: () =>
          import('./pages/learning-calendar/learning-calendar.component').then(
            (m) => m.LearningCalendarComponent
          ),
      },
      {
        path: 'live-class/:id',
        loadComponent: () =>
          import('./pages/live-classroom/live-classroom.component').then((m) => m.LiveClassroomComponent),
      },
      {
        path: 'live-classes',
        loadComponent: () =>
          import('./pages/live-classes/live-classes.component').then((m) => m.LiveClassesComponent),
      },
      {
        path: 'certificates',
        loadComponent: () =>
          import('./pages/certificates/certificates.component').then((m) => m.CertificatesComponent),
      },
      {
        path: 'assessments',
        loadComponent: () =>
          import('./pages/assessments-overview/assessments-overview.component').then(
            (m) => m.AssessmentsOverviewComponent
          ),
      },
      {
        // Submissions and responses for one assessment (organization and teachers).
        path: 'assessments/:assessmentId',
        loadComponent: () =>
          import('./pages/assessment-submissions/assessment-submissions.component').then(
            (m) => m.AssessmentSubmissionsComponent
          ),
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        // An organization admin's read-only view of one teacher's report.
        path: 'reports/teacher/:teacherId',
        loadComponent: () => import('./pages/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'connections',
        loadComponent: () =>
          import('./pages/connections/connections.component').then((m) => m.ConnectionsComponent),
      },
      {
        path: 'people',
        loadComponent: () => import('./pages/people/people.component').then((m) => m.PeopleComponent),
      },
      {
        path: 'people/:tab',
        loadComponent: () => import('./pages/people/people.component').then((m) => m.PeopleComponent),
      },
      // The Directory and Approvals pages merged into People; keep old links working.
      { path: 'directory', redirectTo: 'people', pathMatch: 'full' },
      { path: 'directory/teachers/:id/manage', redirectTo: 'people/teachers' },
      { path: 'directory/students/:id/manage', redirectTo: 'people/students' },
      { path: 'directory/teachers', redirectTo: 'people/teachers' },
      { path: 'directory/students', redirectTo: 'people/students' },
      { path: 'directory/:tab', redirectTo: 'people' },
      { path: 'teachers', redirectTo: 'people/teachers' },
      { path: 'students', redirectTo: 'people/students' },
      { path: 'approval', redirectTo: 'people', pathMatch: 'full' },
      { path: 'approval/teachers', redirectTo: 'people/teachers' },
      { path: 'approval/students', redirectTo: 'people/students' },
      { path: 'approval/:tab', redirectTo: 'people' },
      { path: 'student-approval', redirectTo: 'people/students' },
      {
        path: 'approval-pending',
        loadComponent: () =>
          import('./pages/approval-pending/approval-pending.component').then((m) => m.ApprovalPendingComponent),
      },
      {
        path: '**',
        loadComponent: () =>
          import('./components/under-construction/under-construction.component').then((m) => m.UnderConstructionComponent),
      },
    ],
  },
  { path: '**', redirectTo: '/login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
