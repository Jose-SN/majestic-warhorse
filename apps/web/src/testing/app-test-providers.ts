import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';

import { APP_ENVIRONMENT } from '@shared-services';
import { environment } from '@web-env/environment';
import { reducers } from '@shared-services/store/app.state';

/**
 * Providers a spec needs to create most app services and components: HTTP
 * (with a test backend), router, the real root reducers (no effects) and the app environment. Use it in `TestBed.configureTestingModule({ providers: [...] })`.
 */
/** The settings the app provides in AppModule, for specs that create API services or effects. */
export function provideTestEnvironment(): Provider {
  return { provide: APP_ENVIRONMENT, useValue: environment };
}

export function provideAppTesting(): (Provider | EnvironmentProviders)[] {
  return [
    provideTestEnvironment(),
    provideHttpClient(),
    provideHttpClientTesting(),
    // Catch-all route so a component that navigates on creation does not reject.
    provideRouter([{ path: '**', children: [] }]),
    provideStore(reducers),
  ];
}
