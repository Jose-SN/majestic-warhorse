import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideToastr } from 'ngx-toastr';

import { reducers } from 'src/app/store/app.state';

/**
 * Providers a spec needs to create most app services and components: HTTP
 * (with a test backend), router, the real root reducers (no effects), and
 * toastr. Use it in `TestBed.configureTestingModule({ providers: [...] })`.
 */
export function provideAppTesting(): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(),
    provideHttpClientTesting(),
    // Catch-all route so a component that navigates on creation does not reject.
    provideRouter([{ path: '**', children: [] }]),
    provideStore(reducers),
    provideToastr(),
  ];
}
