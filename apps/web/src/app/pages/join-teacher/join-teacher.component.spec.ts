import type { Mock, MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { JoinCodeOwner } from '@shared-services/api-service/teacher-links-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherLinksFacade } from '@shared-services/store/teacher-links/teacher-links.facade';
import { JoinTeacherComponent } from './join-teacher.component';

describe('JoinTeacherComponent', () => {
  let fixture: ComponentFixture<JoinTeacherComponent>;
  let facade: MockedObject<TeacherLinksFacade>;
  let session: {
    isAuthenticated: () => boolean;
    setPendingJoinCode: Mock;
  };
  let common: MockedObject<CommonService>;
  let router: Router;

  function setup(
    code: string,
    signedIn = true,
    resolve$: Observable<JoinCodeOwner> = of({
      teacher_id: 't1',
      first_name: 'Maya',
      last_name: 'Rao',
    })
  ): HTMLElement {
    facade = {
      resolveJoinCode: vi.fn().mockName('TeacherLinksFacade.resolveJoinCode'),
      requestLink: vi.fn().mockName('TeacherLinksFacade.requestLink'),
    } as unknown as typeof facade;
    facade.resolveJoinCode.mockReturnValue(resolve$);
    session = {
      isAuthenticated: () => signedIn,
      setPendingJoinCode: vi.fn(),
    };
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
    } as unknown as typeof common;

    TestBed.configureTestingModule({
      imports: [JoinTeacherComponent],
      providers: [
        provideRouter([]),
        { provide: TeacherLinksFacade, useValue: facade },
        { provide: SessionFacade, useValue: session },
        { provide: CommonService, useValue: common },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: new Map([['code', code]]) } },
        },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(JoinTeacherComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';

  it('keeps the code and sends a signed-out visitor to log in', () => {
    setup('K7M2Q9XA', false);
    expect(session.setPendingJoinCode).toHaveBeenCalledWith('K7M2Q9XA');
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(facade.resolveJoinCode).not.toHaveBeenCalled();
  });

  it('rejects a code that is not letters and digits without calling the server', () => {
    const el = setup('../etc');
    expect(text(el)).toContain('This join link is not valid.');
    expect(facade.resolveJoinCode).not.toHaveBeenCalled();
  });

  it('names the teacher and asks before sending', () => {
    const el = setup('k7m2q9xa');
    expect(facade.resolveJoinCode).toHaveBeenCalledWith('K7M2Q9XA');
    expect(text(el)).toContain('Study with Maya Rao?');
    expect(facade.requestLink).not.toHaveBeenCalled();
  });

  it('sends the request, clears the saved code and opens Connections', () => {
    setup('K7M2Q9XA');
    facade.requestLink.mockReturnValue(of({ created: true }));

    fixture.componentInstance.send();

    expect(facade.requestLink).toHaveBeenCalledWith({ joinCode: 'K7M2Q9XA' });
    expect(session.setPendingJoinCode).toHaveBeenCalledWith(null);
    expect(router.navigate).toHaveBeenCalledWith(['/connections']);
  });

  it('shows the server message when the code is unknown', () => {
    const el = setup(
      'NOPE1234',
      true,
      throwError(() => ({ message: 'Join code not found' }))
    );
    expect(text(el)).toContain('Join code not found');
  });
});
