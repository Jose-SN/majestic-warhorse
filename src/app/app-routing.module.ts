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
        path: 'course-details',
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
        path: 'directory/teachers/:id/manage',
        loadComponent: () =>
          import('./components/view-assigned-students/view-assigned-students.component').then(
            (m) => m.ViewAssignedStudentsComponent,
          ),
      },
      {
        path: 'directory/students/:id/manage',
        loadComponent: () =>
          import('./components/view-assigned-teachers/view-assigned-teachers.component').then(
            (m) => m.ViewAssignedTeachersComponent,
          ),
      },
      {
        path: 'directory',
        loadComponent: () =>
          import('./pages/directory-page/directory-page.component').then((m) => m.DirectoryPageComponent),
      },
      {
        path: 'directory/:tab',
        loadComponent: () =>
          import('./pages/directory-page/directory-page.component').then((m) => m.DirectoryPageComponent),
      },
      { path: 'teachers', redirectTo: 'directory/teachers' },
      { path: 'students', redirectTo: 'directory/students' },
      {
        path: 'approval',
        loadComponent: () => import('./pages/approval-page/approval-page.component').then((m) => m.ApprovalPageComponent),
      },
      {
        path: 'approval/:tab',
        loadComponent: () => import('./pages/approval-page/approval-page.component').then((m) => m.ApprovalPageComponent),
      },
      { path: 'student-approval', redirectTo: 'approval/students' },
      {
        path: 'approval-pending',
        loadComponent: () =>
          import('./pages/approval-pending/approval-pending.component').then((m) => m.ApprovalPendingComponent),
      },
      {
        path: 'assign-teacher',
        loadComponent: () =>
          import('./pages/student-teacher-assign-list/student-teacher-assign-list.component').then(
            (m) => m.StudentTeacherAssignListComponent,
          ),
      },
      {
        path: 'invite-teacher',
        loadComponent: () =>
          import('./pages/invite-teacher/invite-teacher.component').then((m) => m.InviteTeacherComponent),
      },
      {
        path: 'invite-student',
        loadComponent: () =>
          import('./pages/invite-student/invite-student.component').then((m) => m.InviteStudentComponent),
      },
      {
        path: 'assessment',
        loadComponent: () => import('./pages/questionnaire/questionnaire.component').then((m) => m.QuestionnaireComponent),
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
