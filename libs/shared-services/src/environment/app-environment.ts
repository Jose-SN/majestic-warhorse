import { InjectionToken, inject } from '@angular/core';

/**
 * Build-time settings every app provides: backend URLs, identity and OAuth endpoints.
 * Shared code reads them through `APP_ENVIRONMENT`, so it never imports an app's own
 * `environment.ts` and a second app can supply different values.
 */
export interface AppEnvironment {
  production: boolean;
  appVersion: string;
  appUrl: string;
  /** Identity (IAM) application id this app signs in as. */
  client_id: string;
  /** Base URL of the identity backend, ending in a slash. */
  iamApi: string;
  /** Base URL of the main (logic) backend, ending in a slash. */
  majesticWarhorseApi: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export const APP_ENVIRONMENT = new InjectionToken<AppEnvironment>('APP_ENVIRONMENT', {
  factory: () => {
    throw new Error(
      'APP_ENVIRONMENT is not provided. Add { provide: APP_ENVIRONMENT, useValue: environment } to the app providers.'
    );
  },
});

/** Reads `APP_ENVIRONMENT` in an injection context (a field initializer or constructor). */
export function injectEnvironment(): AppEnvironment {
  return inject(APP_ENVIRONMENT);
}
