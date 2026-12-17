import { ErrorHandler, NgModule } from '@angular/core';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { ServiceWorkerModule } from '@angular/service-worker';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http'; // Import HttpClientModule
import { ParticleComponent } from './particle/particle.component';
import { NgxSpinnerModule } from 'ngx-spinner';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { SpinnerInterceptor } from './interceptors/spinner.interceptor';
import { HeaderInterceptors } from './interceptors/header.interceptor';
import { StarRatingModule } from 'angular-star-rating';
import { CommonDialogComponent } from '@shared-ui';
import { DatePipe } from '@angular/common';
import { PortalModule } from '@angular/cdk/portal';
import { FormsModule } from '@angular/forms';
import { EffectsModule } from '@ngrx/effects';
import { StoreModule } from '@ngrx/store';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';
import { environment } from '@web-env/environment';
import { APP_ENVIRONMENT } from '@shared-services';
import { actionSanitizer, metaReducers, reducers, stateSanitizer } from '@shared-services/store';
import { IamEffects } from '@shared-services/store/iam/iam.effects';
import { CoursesEffects } from '@shared-services/store/courses/courses.effects';
import { StudentsEffects } from '@shared-services/store/students/students.effects';
import { TeachersEffects } from '@shared-services/store/teachers/teachers.effects';
import { BrandingEffects } from '@shared-services/store/branding/branding.effects';
import { FavoritesEffects } from '@shared-services/store/favorites/favorites.effects';
import { DiscussionsEffects } from '@shared-services/store/discussions/discussions.effects';
import { UserRoleEffects } from '@shared-services/store/user-role/user-role.effects';
import { QuestionnaireEffects } from '@shared-services/store/questionnaire/questionnaire.effects';
import { ChatEffects } from '@shared-services/store/chat/chat.effects';
import { MailEffects } from '@shared-services/store/mail/mail.effects';
import { FileDownloadEffects } from '@shared-services/store/file-download/file-download.effects';
import { HealthCheckEffects } from '@shared-services/store/health-check/health-check.effects';
import { TeacherStudentMapEffects } from '@shared-services/store/teacher-student-map/teacher-student-map.effects';
import { EnrollmentEffects } from '@shared-services/store/enrollment/enrollment.effects';
import { NotesEffects } from '@shared-services/store/notes/notes.effects';
import { AnnouncementsEffects } from '@shared-services/store/announcements/announcements.effects';
import { CertificatesEffects } from '@shared-services/store/certificates/certificates.effects';
import { AssessmentsEffects } from '@shared-services/store/assessments/assessments.effects';
import { NotificationsEffects } from '@shared-services/store/notifications/notifications.effects';
import { LearningHistoryEffects } from '@shared-services/store/learning-history/learning-history.effects';
import { QuestionBanksEffects } from '@shared-services/store/question-banks/question-banks.effects';
import { ReportingEffects } from '@shared-services/store/reporting/reporting.effects';
import { PrivacyEffects } from '@shared-services/store/privacy/privacy.effects';
import { PaymentsEffects } from '@shared-services/store/payments/payments.effects';
import { LiveClassesEffects } from '@shared-services/store/live-classes/live-classes.effects';
import { CategoryEffects } from '@shared-services/store/category/category.effects';
import { TeacherLinksEffects } from '@shared-services/store/teacher-links/teacher-links.effects';
import { AiLearningEffects } from '@shared-services/store/ai-learning/ai-learning.effects';
import { AuditEffects } from '@shared-services/store/audit/audit.effects';
import { MediaUrlEffects } from '@shared-services/store/media-url/media-url.effects';

@NgModule({
  imports: [
    AppComponent,
    BrowserModule,
    FormsModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: false,
      registrationStrategy: 'registerWhenStable:30000',
    }),
    HttpClientModule,
    ParticleComponent,
    NgxSpinnerModule,
    StarRatingModule.forRoot(),
    CommonDialogComponent,
    PortalModule,
    StoreModule.forRoot(reducers, {
      metaReducers,
      runtimeChecks: {
        strictStateImmutability: true,
        strictActionImmutability: true,
        strictStateSerializability: !environment.production,
        strictActionSerializability: !environment.production,
        // Zoneless: there is no NgZone, so this check is disabled.
        strictActionWithinNgZone: false,
        strictActionTypeUniqueness: true,
      },
    }),
    EffectsModule.forRoot([
      IamEffects,
      CoursesEffects,
      StudentsEffects,
      TeachersEffects,
      BrandingEffects,
      FavoritesEffects,
      DiscussionsEffects,
      UserRoleEffects,
      QuestionnaireEffects,
      ChatEffects,
      MailEffects,
      FileDownloadEffects,
      HealthCheckEffects,
      TeacherStudentMapEffects,
      EnrollmentEffects,
      NotesEffects,
      AnnouncementsEffects,
      CertificatesEffects,
      AuditEffects,
      MediaUrlEffects,
      AssessmentsEffects,
      NotificationsEffects,
      LearningHistoryEffects,
      QuestionBanksEffects,
      ReportingEffects,
      PrivacyEffects,
      PaymentsEffects,
      LiveClassesEffects,
      CategoryEffects,
      TeacherLinksEffects,
      AiLearningEffects,
    ]),
    ...(environment.production
      ? []
      : [
          StoreDevtoolsModule.instrument({
            maxAge: 25,
            logOnly: false,
            connectInZone: false,
            actionSanitizer,
            stateSanitizer,
            features: {
              persist: false,
            },
          }),
        ]),
  ],
  providers: [
    // { provide: HTTP_INTERCEPTORS, useClass: SpinnerInterceptor, multi: true },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: HeaderInterceptors,
      multi: true,
    },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    DatePipe,
    { provide: APP_ENVIRONMENT, useValue: environment },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}