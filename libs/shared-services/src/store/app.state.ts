import { ActionReducerMap, MetaReducer } from '@ngrx/store';
import { iamReducer } from './iam/iam.reducer';
import { IamState } from './iam/iam.state';
import { sessionReducer } from './session/session.reducer';
import { SessionState } from './session/session.state';
import { sessionPersistenceMetaReducer } from './session/session.persistence';
import { coursesReducer } from './courses/courses.reducer';
import { CoursesState } from './courses/courses.state';
import { studentsReducer } from './students/students.reducer';
import { StudentsState } from './students/students.state';
import { teachersReducer } from './teachers/teachers.reducer';
import { TeachersState } from './teachers/teachers.state';
import { brandingReducer } from './branding/branding.reducer';
import { BrandingState } from './branding/branding.state';
import { favoritesReducer } from './favorites/favorites.reducer';
import { FavoritesState } from './favorites/favorites.state';
import { discussionsReducer } from './discussions/discussions.reducer';
import { DiscussionsState } from './discussions/discussions.state';
import { userRoleReducer } from './user-role/user-role.reducer';
import { UserRoleState } from './user-role/user-role.state';
import { questionnaireReducer } from './questionnaire/questionnaire.reducer';
import { QuestionnaireState } from './questionnaire/questionnaire.state';
import { chatReducer } from './chat/chat.reducer';
import { ChatState } from './chat/chat.state';
import { mailReducer } from './mail/mail.reducer';
import { MailState } from './mail/mail.state';
import { fileDownloadReducer } from './file-download/file-download.reducer';
import { FileDownloadState } from './file-download/file-download.state';
import { healthCheckReducer } from './health-check/health-check.reducer';
import { HealthCheckState } from './health-check/health-check.state';
import { teacherStudentMapReducer } from './teacher-student-map/teacher-student-map.reducer';
import { TeacherStudentMapState } from './teacher-student-map/teacher-student-map.state';
import { enrollmentReducer } from './enrollment/enrollment.reducer';
import { EnrollmentState } from './enrollment/enrollment.state';
import { notesReducer } from './notes/notes.reducer';
import { NotesState } from './notes/notes.state';
import { announcementsReducer } from './announcements/announcements.reducer';
import { AnnouncementsState } from './announcements/announcements.state';
import { certificatesReducer } from './certificates/certificates.reducer';
import { CertificatesState } from './certificates/certificates.state';
import { aiLearningReducer } from './ai-learning/ai-learning.reducer';
import { AiLearningState } from './ai-learning/ai-learning.state';
import { assessmentsReducer } from './assessments/assessments.reducer';
import { AssessmentsState } from './assessments/assessments.state';
import { notificationsReducer } from './notifications/notifications.reducer';
import { NotificationsState } from './notifications/notifications.state';
import { learningHistoryReducer } from './learning-history/learning-history.reducer';
import { LearningHistoryState } from './learning-history/learning-history.state';
import { questionBanksReducer } from './question-banks/question-banks.reducer';
import { QuestionBanksState } from './question-banks/question-banks.state';
import { reportingReducer } from './reporting/reporting.reducer';
import { ReportingState } from './reporting/reporting.state';
import { privacyReducer } from './privacy/privacy.reducer';
import { PrivacyState } from './privacy/privacy.state';
import { paymentsReducer } from './payments/payments.reducer';
import { PaymentsState } from './payments/payments.state';
import { liveClassesReducer } from './live-classes/live-classes.reducer';
import { LiveClassesState } from './live-classes/live-classes.state';
import { teacherLinksReducer } from './teacher-links/teacher-links.reducer';
import { TeacherLinksState } from './teacher-links/teacher-links.state';
import { categoryReducer } from './category/category.reducer';
import { CategoryState } from './category/category.state';

/**
 * Root store. Only the `session` slice is persisted (hydrated from and mirrored
 * to sessionStorage / localStorage by sessionPersistenceMetaReducer); the rest
 * of the store stays in-memory.
 */
export interface AppState {
  iam: IamState;
  session: SessionState;
  courses: CoursesState;
  students: StudentsState;
  teachers: TeachersState;
  branding: BrandingState;
  favorites: FavoritesState;
  discussions: DiscussionsState;
  userRole: UserRoleState;
  questionnaire: QuestionnaireState;
  chat: ChatState;
  mail: MailState;
  fileDownload: FileDownloadState;
  healthCheck: HealthCheckState;
  teacherStudentMap: TeacherStudentMapState;
  enrollment: EnrollmentState;
  notes: NotesState;
  announcements: AnnouncementsState;
  certificates: CertificatesState;
  aiLearning: AiLearningState;
  assessments: AssessmentsState;
  notifications: NotificationsState;
  learningHistory: LearningHistoryState;
  questionBanks: QuestionBanksState;
  reporting: ReportingState;
  privacy: PrivacyState;
  payments: PaymentsState;
  liveClasses: LiveClassesState;
  category: CategoryState;
  teacherLinks: TeacherLinksState;
}

export const reducers: ActionReducerMap<AppState> = {
  iam: iamReducer,
  session: sessionReducer,
  courses: coursesReducer,
  students: studentsReducer,
  teachers: teachersReducer,
  branding: brandingReducer,
  favorites: favoritesReducer,
  discussions: discussionsReducer,
  userRole: userRoleReducer,
  questionnaire: questionnaireReducer,
  chat: chatReducer,
  mail: mailReducer,
  fileDownload: fileDownloadReducer,
  healthCheck: healthCheckReducer,
  teacherStudentMap: teacherStudentMapReducer,
  enrollment: enrollmentReducer,
  notes: notesReducer,
  announcements: announcementsReducer,
  certificates: certificatesReducer,
  aiLearning: aiLearningReducer,
  assessments: assessmentsReducer,
  notifications: notificationsReducer,
  learningHistory: learningHistoryReducer,
  questionBanks: questionBanksReducer,
  reporting: reportingReducer,
  privacy: privacyReducer,
  payments: paymentsReducer,
  liveClasses: liveClassesReducer,
  category: categoryReducer,
  teacherLinks: teacherLinksReducer,
};

export const metaReducers: MetaReducer<AppState>[] = [sessionPersistenceMetaReducer];
