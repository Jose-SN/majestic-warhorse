import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HeaderInterceptors } from './header.interceptor';
import { CommonService } from '../shared/services/common.service';
import { LogoutService } from '../core/auth/logout.service';
import { AppContextService } from '../core/app-context.service';
import { SessionFacade } from '../store/session/session.facade';

describe('HeaderInterceptors', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let session: { token: string | null };
  let logout: jasmine.SpyObj<LogoutService>;
  let common: jasmine.SpyObj<CommonService>;

  beforeEach(() => {
    session = { token: 'session-token' };
    logout = jasmine.createSpyObj<LogoutService>('LogoutService', ['logOutApplication']);
    logout.logOutApplication.and.callFake(() => (session.token = null));
    common = jasmine.createSpyObj<CommonService>('CommonService', ['openToaster']);

    TestBed.configureTestingModule({
      providers: [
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

  it('logs out once when the session token is rejected', () => {
    http.get('/api/a').subscribe({ error: () => undefined });
    http.get('/api/b').subscribe({ error: () => undefined });
    backend.expectOne('/api/a').flush({ msg: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/b').flush({ msg: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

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
