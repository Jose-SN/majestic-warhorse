import { NgModule } from '@angular/core';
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
    EffectsModule.forRoot([IamEffects]),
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
    DatePipe,
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}