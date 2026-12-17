import { TestBed } from '@angular/core/testing';

import { APP_ENVIRONMENT, AppEnvironment, injectEnvironment } from './app-environment';

const sample: AppEnvironment = {
  production: false,
  appVersion: '1.0.0',
  appUrl: 'http://localhost:4200',
  client_id: 'demo',
  iamApi: 'http://iam/',
  majesticWarhorseApi: 'http://logic/',
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon',
};

describe('APP_ENVIRONMENT', () => {
  it('gives shared code the values the app provides', () => {
    TestBed.configureTestingModule({ providers: [{ provide: APP_ENVIRONMENT, useValue: sample }] });
    expect(TestBed.runInInjectionContext(() => injectEnvironment())).toBe(sample);
  });

  it('lets a later provider override an earlier one', () => {
    const other = { ...sample, majesticWarhorseApi: 'http://other/' };
    TestBed.configureTestingModule({
      providers: [
        { provide: APP_ENVIRONMENT, useValue: sample },
        { provide: APP_ENVIRONMENT, useValue: other },
      ],
    });
    expect(TestBed.inject(APP_ENVIRONMENT).majesticWarhorseApi).toBe('http://other/');
  });
});
