import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { PostLoginWorkflowService } from '@web-app/core/auth/post-login-workflow.service';
import {
  ConnectionLink,
  DiscoverableTeacher,
} from '@shared-services/api-service/teacher-links-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherLinksFacade } from '@shared-services/store/teacher-links/teacher-links.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';
import { ConnectionsComponent } from './connections.component';

const link = (over: Partial<ConnectionLink>): ConnectionLink => ({
  id: 'l1',
  teacher_id: 't1',
  student_id: 's1',
  status: 'pending',
  requested_by: 'student',
  created_at: '2026-01-01',
  updated_at: '2026-01-01',
  person: { user_id: 'p1', first_name: 'Maya', last_name: 'Rao' },
  ...over,
});

describe('ConnectionsComponent', () => {
  let fixture: ComponentFixture<ConnectionsComponent>;
  let facade: MockedObject<TeacherLinksFacade>;
  let userRole: MockedObject<UserRoleFacade>;
  let postLogin: MockedObject<PostLoginWorkflowService>;
  let common: MockedObject<CommonService>;
  let capabilities: Set<string>;

  let myTeachers$: BehaviorSubject<ConnectionLink[]>;
  let studentRequests$: BehaviorSubject<ConnectionLink[]>;
  let approvedStudents$: BehaviorSubject<ConnectionLink[]>;
  let discoverable$: BehaviorSubject<DiscoverableTeacher[]>;
  let joinCode$: BehaviorSubject<string | null>;

  function setup(canTeach = false): HTMLElement {
    capabilities = new Set(canTeach ? ['assignment.manage'] : []);
    myTeachers$ = new BehaviorSubject<ConnectionLink[]>([]);
    studentRequests$ = new BehaviorSubject<ConnectionLink[]>([]);
    approvedStudents$ = new BehaviorSubject<ConnectionLink[]>([]);
    discoverable$ = new BehaviorSubject<DiscoverableTeacher[]>([]);
    joinCode$ = new BehaviorSubject<string | null>(null);

    facade = {
      loadConnections: vi.fn().mockName('TeacherLinksFacade.loadConnections'),
      discoverTeachers: vi.fn().mockName('TeacherLinksFacade.discoverTeachers'),
      requestLink: vi.fn().mockName('TeacherLinksFacade.requestLink'),
      approve: vi.fn().mockName('TeacherLinksFacade.approve'),
      reject: vi.fn().mockName('TeacherLinksFacade.reject'),
      removeLink: vi.fn().mockName('TeacherLinksFacade.removeLink'),
      loadJoinCode: vi.fn().mockName('TeacherLinksFacade.loadJoinCode'),
      rotateJoinCode: vi.fn().mockName('TeacherLinksFacade.rotateJoinCode'),
      myTeachers$,
      studentRequests$,
      approvedStudents$,
      discoverable$,
      joinCode$,
      loading$: of(false),
      discovering$: of(false),
      submitting$: of(false),
      error$: of(null),
    } as unknown as typeof facade;
    userRole = {
      becomeTeacher: vi.fn().mockName('UserRoleFacade.becomeTeacher'),
    } as unknown as typeof userRole;
    postLogin = {
      refreshContext: vi.fn().mockName('PostLoginWorkflowService.refreshContext'),
    } as unknown as typeof postLogin;
    postLogin.refreshContext.mockResolvedValue();
    common = {
      openToaster: vi.fn().mockName('CommonService.openToaster'),
    } as unknown as typeof common;

    TestBed.configureTestingModule({
      imports: [ConnectionsComponent],
      providers: [
        { provide: TeacherLinksFacade, useValue: facade },
        { provide: UserRoleFacade, useValue: userRole },
        { provide: PostLoginWorkflowService, useValue: postLogin },
        { provide: CommonService, useValue: common },
        { provide: SessionFacade, useValue: { hasCapability: (c: string) => capabilities.has(c) } },
      ],
    });
    fixture = TestBed.createComponent(ConnectionsComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';

  it('loads connections and the teacher list on open', () => {
    setup();
    expect(facade.loadConnections).toHaveBeenCalled();
    expect(facade.discoverTeachers).toHaveBeenCalledWith('');
    expect(facade.loadJoinCode).not.toHaveBeenCalled();
  });

  it('offers to become a teacher, and hides teacher tools, for a plain student', () => {
    const el = setup(false);
    expect(text(el)).toContain('Become a teacher');
    expect(text(el)).not.toContain('Invite students');
  });

  it('shows the join code and request inbox for an independent teacher', () => {
    const el = setup(true);
    joinCode$.next('K7M2Q9XA');
    studentRequests$.next([
      link({ id: 'r1', person: { user_id: 's9', first_name: 'Sam', last_name: 'Lee' } }),
    ]);
    fixture.detectChanges();

    expect(facade.loadJoinCode).toHaveBeenCalled();
    expect(text(el)).toContain('K7M2Q9XA');
    expect(text(el)).toContain('Sam Lee');
    expect(text(el)).not.toContain('Become a teacher');
  });

  it('approves and declines through the facade', () => {
    const el = setup(true);
    studentRequests$.next([link({ id: 'r1' })]);
    fixture.detectChanges();

    const buttons = Array.from(el.querySelectorAll('button'));
    buttons.find((b) => b.textContent?.trim() === 'Approve')!.click();
    buttons.find((b) => b.textContent?.trim() === 'Decline')!.click();

    expect(facade.approve).toHaveBeenCalledWith('r1');
    expect(facade.reject).toHaveBeenCalledWith('r1');
  });

  it('sends a request by join code, trimmed and upper case', () => {
    setup();
    facade.requestLink.mockReturnValue(of({ created: true }));

    fixture.componentInstance.codeControl.setValue('  k7m2q9xa ');
    fixture.componentInstance.requestByCode();

    expect(facade.requestLink).toHaveBeenCalledWith({ joinCode: 'K7M2Q9XA' });
    expect(common.openToaster).toHaveBeenCalled();
  });

  it('does not send an empty join code', () => {
    setup();
    fixture.componentInstance.requestByCode();
    expect(facade.requestLink).not.toHaveBeenCalled();
    expect(fixture.componentInstance.codeControl.touched).toBe(true);
  });

  it('tells the student when the request fails', () => {
    setup();
    facade.requestLink.mockReturnValue(throwError(() => ({ message: 'Join code not found' })));

    fixture.componentInstance.codeControl.setValue('NOPE1234');
    fixture.componentInstance.requestByCode();

    const toast = vi.mocked(common.openToaster).mock.lastCall![0];
    expect(toast.message).toContain('Join code not found');
  });

  it('disables asking a teacher who is already pending or approved, but not a declined one', () => {
    const el = setup();
    discoverable$.next([
      { teacher_id: 't1', course_count: 2, first_name: 'Maya', last_name: 'Rao' },
      { teacher_id: 't2', course_count: 1, first_name: 'Sam', last_name: 'Lee' },
    ]);
    myTeachers$.next([
      link({ id: 'a', teacher_id: 't1', status: 'pending' }),
      link({ id: 'b', teacher_id: 't2', status: 'rejected' }),
    ]);
    fixture.detectChanges();

    expect(text(el)).toContain('Already asked');
    const ask = Array.from(el.querySelectorAll('button')).filter(
      (b) => b.textContent?.trim() === 'Ask to join'
    );
    expect(ask.length).toBe(1);
    facade.requestLink.mockReturnValue(of({ created: true }));
    ask[0].click();
    expect(facade.requestLink).toHaveBeenCalledWith({ teacherId: 't2' });
  });

  it('refreshes the context after becoming a teacher', async () => {
    setup();
    userRole.becomeTeacher.mockReturnValue(of({ created: true }));

    fixture.componentInstance.becomeTeacher();
    await fixture.whenStable();

    expect(postLogin.refreshContext).toHaveBeenCalled();
    expect(facade.loadJoinCode).toHaveBeenCalled();
    expect(fixture.componentInstance.becoming()).toBe(false);
  });
});
