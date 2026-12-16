import { ErrorHandler, NgModule } from '@angular/core';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { ServiceWorkerModule } from '@angular/service-worker';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http'; // Import HttpClientModule
import { ParticleComponent } from './particle/particle.component';
import { ToastrModule } from 'ngx-toastr';
import { NgxSpinnerModule } from 'ngx-spinner';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { SpinnerInterceptor } from './interceptors/spinner.interceptor';
import { HeaderInterceptors } from './interceptors/header.interceptor';
import { StarRatingModule } from 'angular-star-rating';
import { CommonDialogComponent } from './components/common-dialog/common-dialog.component';
import { DatePipe } from '@angular/common';
import { PortalModule } from '@angular/cdk/portal';
import { FormsModule } from '@angular/forms';
import { EffectsModule } from '@ngrx/effects';
import { StoreModule } from '@ngrx/store';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';
import { environment } from 'src/environments/environment';
import { actionSanitizer, metaReducers, reducers, stateSanitizer } from './store';
import { IamEffects } from './store/iam/iam.effects';
import { CoursesEffects } from './store/courses/courses.effects';
import { StudentsEffects } from './store/students/students.effects';
import { TeachersEffects } from './store/teachers/teachers.effects';
import { BrandingEffects } from './store/branding/branding.effects';
import { FavoritesEffects } from './store/favorites/favorites.effects';
import { DiscussionsEffects } from './store/discussions/discussions.effects';
import { UserRoleEffects } from './store/user-role/user-role.effects';
import { QuestionnaireEffects } from './store/questionnaire/questionnaire.effects';
import { ChatEffects } from './store/chat/chat.effects';
import { MailEffects } from './store/mail/mail.effects';
import { FileDownloadEffects } from './store/file-download/file-download.effects';
import { HealthCheckEffects } from './store/health-check/health-check.effects';
import { TeacherStudentMapEffects } from './store/teacher-student-map/teacher-student-map.effects';
import { EnrollmentEffects } from './store/enrollment/enrollment.effects';
import { NotesEffects } from './store/notes/notes.effects';
import { AnnouncementsEffects } from './store/announcements/announcements.effects';
import { CertificatesEffects } from './store/certificates/certificates.effects';
import { AssessmentsEffects } from './store/assessments/assessments.effects';
import { NotificationsEffects } from './store/notifications/notifications.effects';
import { LearningHistoryEffects } from './store/learning-history/learning-history.effects';
import { QuestionBanksEffects } from './store/question-banks/question-banks.effects';
import { ReportingEffects } from './store/reporting/reporting.effects';
import { PrivacyEffects } from './store/privacy/privacy.effects';
import { PaymentsEffects } from './store/payments/payments.effects';
import { LiveClassesEffects } from './store/live-classes/live-classes.effects';
import { CategoryEffects } from './store/category/category.effects';
import { TeacherLinksEffects } from './store/teacher-links/teacher-links.effects';
import { AiLearningEffects } from './store/ai-learning/ai-learning.effects';
import { AuditEffects } from './store/audit/audit.effects';
import { MediaUrlEffects } from './store/media-url/media-url.effects';

@NgModule({
  declarations: [AppComponent],
  imports: [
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
    ToastrModule.forRoot(),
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
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}