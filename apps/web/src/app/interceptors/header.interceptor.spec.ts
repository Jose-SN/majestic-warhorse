import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HeaderInterceptors } from './header.interceptor';
import { CommonService } from '../shared/services/common.service';
import { LogoutService } from '../core/auth/logout.service';
import { AppContextService } from '@shared-services/core/app-context.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { ContextMode } from '@shared-services/store/session/session.state';
import { environment } from '@web-env/environment';
import { provideTestEnvironment } from '@web-testing/app-test-providers';

describe('HeaderInterceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let session: {
    token: string | null;
    contextMode: () => ContextMode | null;
    organizationId: () => string | null;
  };
  let contextMode: ContextMode | null;
  let organizationId: string | null;
  let logout: MockedObject<LogoutService>;
  let common: MockedObject<CommonService>;

  beforeEach(() => {
    contextMode = null;
    organizationId = null;
    session = {
      token: 'session-token',
      contextMode: () => contextMode,
      organizationId: () => organizationId,
    };
    logout = {
      logOutApplication: vi.fn().mockName('LogoutService.logOutApplication'),
    } as unknown as typeof logout;
    logout.logOutApplication.mockImplementation(() => (session.token = null));
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
    } as unknown as typeof common;

    TestBed.configureTestingModule({
      providers: [
        provideTestEnvironment(),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: HeaderInterceptors, multi: true },
        { provide: SessionFacade, useValue: session },
        { provide: LogoutService, useValue: logout },
        { provide: CommonService, useValue: common },
        { provide: AppContextService, useValue: { getAppIdSync: () => 'app-1' } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('adds the bearer token and app id headers', () => {
    http.get('/api/courses').subscribe();
    const req = backend.expectOne('/api/courses');
    expect(req.request.headers.get('Authorization')).toBe('Bearer session-token');
    expect(req.request.headers.get('x-app-id')).toBe('app-1');
    req.flush({});
  });

  describe('learning context headers', () => {
    const logicUrl = `${environment.majesticWarhorseApi}course/get`;

    it('sends the organization id when acting inside an organization', () => {
      contextMode = 'organization';
      organizationId = 'org-1';
      http.get(logicUrl).subscribe();
      const req = backend.expectOne(logicUrl);
      expect(req.request.headers.get('x-organization-id')).toBe('org-1');
      expect(req.request.headers.has('x-learning-context')).toBe(false);
      req.flush({});
    });

    it('asks for personal mode when acting on their own', () => {
      contextMode = 'personal';
      http.get(logicUrl).subscribe();
      const req = backend.expectOne(logicUrl);
      expect(req.request.headers.get('x-learning-context')).toBe('personal');
      expect(req.request.headers.has('x-organization-id')).toBe(false);
      req.flush({});
    });

    it('sends neither before a context is chosen', () => {
      http.get(logicUrl).subscribe();
      const req = backend.expectOne(logicUrl);
      expect(req.request.headers.has('x-organization-id')).toBe(false);
      expect(req.request.headers.has('x-learning-context')).toBe(false);
      req.flush({});
    });

    it('does not add context headers to other origins', () => {
      contextMode = 'organization';
      organizationId = 'org-1';
      http.get('https://iam.example.com/users').subscribe();
      const req = backend.expectOne('https://iam.example.com/users');
      expect(req.request.headers.has('x-organization-id')).toBe(false);
      req.flush({});
    });
  });

  it('logs out once when the session token is rejected', () => {
    http.get('/api/a').subscribe({ error: () => undefined });
    http.get('/api/b').subscribe({ error: () => undefined });
    backend
      .expectOne('/api/a')
      .flush({ msg: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });
    backend
      .expectOne('/api/b')
      .flush({ msg: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(logout.logOutApplication).toHaveBeenCalledTimes(1);
    expect(common.openToaster).toHaveBeenCalledTimes(1);
  });

  it('leaves a 401 from a token-less call (e.g. wrong password) to the caller', () => {
    session.token = null;
    let status = 0;
    http.post('/iam/login', {}).subscribe({ error: (e) => (status = e.status) });
    backend.expectOne('/iam/login').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(logout.logOutApplication).not.toHaveBeenCalled();
  });

  it('does not log out on other errors', () => {
    http.get('/api/x').subscribe({ error: () => undefined });
    backend.expectOne('/api/x').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(logout.logOutApplication).not.toHaveBeenCalled();
  });
});
