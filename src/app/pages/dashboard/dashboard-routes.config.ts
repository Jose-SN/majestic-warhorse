/** App shell child routes — sidenav + programmatic navigation (flat URLs). */
export const DASHBOARD_NAV_ROUTES = {
  overview: '/dashboard',
  aiMode: '/ai-mode',
  courseOverview: '/course-overview',
  courses: '/courses',
  courseUpload: '/course-upload',
  courseDetails: '/course-details',
  courseDetailsFor: (courseId: string) => `/course-details/${courseId}`,
  settings: '/settings',
  account: '/settings/account',
  customizeApp: '/settings/customize',
  more: '/more',
  designTokens: '/design-tokens',
  pricing: '/pricing',
  library: '/library',
  learningHistory: '/insights',
  learningCalendar: '/learning-calendar',
  reports: '/reports',
  teacherReportFor: (teacherId: string) => `/reports/teacher/${teacherId}`,
  assessments: '/assessments',
  assessmentFor: (assessmentId: string) => `/assessments/${assessmentId}`,
  certificates: '/certificates',
  liveClasses: '/live-classes',
  liveClassFor: (liveClassId: string) => `/live-class/${liveClassId}`,
  people: '/people',
  connections: '/connections',
  teachers: '/people/teachers',
  students: '/people/students',
  teacherApproval: '/people/teachers',
  studentApproval: '/people/students',
  approvalPending: '/approval-pending',
  switchOrg: '/org-picker',
  howItWorks: '/how-it-works',
  website: '/website',
} as const;

/** Route segments that show the grid + scanline backdrop in the main content area. */
export const DASHBOARD_TECHNICAL_BACKDROP_SEGMENTS = [
  'dashboard',
  'course-overview',
  'settings',
  'more',
  'ai-mode',
  'courses',
  'pricing',
  'library',
] as const;

/** Path segments that should highlight a nav item. */
export const DASHBOARD_NAV_ACTIVE_SEGMENTS = {
  overview: ['dashboard', 'course-overview'],
  aiMode: ['ai-mode'],
  settings: ['settings'],
  account: ['settings'],
  customizeApp: ['settings'],
  more: ['more'],
  pricing: ['pricing'],
  library: ['library'],
  learningHistory: ['insights'],
  learningCalendar: ['learning-calendar'],
  reports: ['reports'],
  assessments: ['assessments'],
  certificates: ['certificates'],
  liveClasses: ['live-classes', 'live-class'],
  courses: ['courses', 'course-details', 'course-upload'],
  people: ['people'],
  connections: ['connections'],
  approvalPending: ['approval-pending'],
  howItWorks: ['how-it-works'],
  website: ['website'],
} as const;

/** True when the current URL path matches any of the given first-level segments. */
export function isDashboardNavActive(url: string, segments: readonly string[]): boolean {
  const path = url.split('?')[0].split('#')[0];
  return segments.some((segment) => {
    if (segment === 'dashboard') {
      return path === '/dashboard' || path === '/';
    }
    return path === `/${segment}` || path.startsWith(`/${segment}/`);
  });
}
