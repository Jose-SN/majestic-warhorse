import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { flushPromises } from '@web-testing/flush';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { PeopleComponent } from './people.component';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { TeacherStudentMapFacade } from '@shared-services/store/teacher-student-map/teacher-student-map.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { DashboardService } from '../dashboard/dashboard.service';
import {
  RosterDisplayService,
  RosterDisplayUser,
} from '@shared-services/api-service/roster-display.service';
import { ApproveTeacherService } from '../approval-list/approve-teacher.service';
import { AssignTeacherService } from '@shared-services/core/assign-teacher.service';

describe('PeopleComponent', () => {
  const teachers = [
    {
      id: 't1',
      rosterRowId: 'rt1',
      firstName: 'Elena',
      lastName: 'Vance',
      email: 'elena@school.org',
      status: 'active',
    },
    {
      id: 't2',
      rosterRowId: 'rt2',
      firstName: 'Aisha',
      lastName: 'Mansoor',
      email: 'aisha@school.org',
      status: 'pending',
    },
    {
      id: 't3',
      rosterRowId: 'rt3',
      firstName: 'Marcus',
      lastName: 'Chen',
      email: 'marcus@school.org',
      status: 'suspended',
    },
  ] as RosterDisplayUser[];
  const students = [
    {
      id: 's1',
      rosterRowId: 'rs1',
      firstName: 'Maya',
      lastName: 'Lin',
      email: 'maya@school.org',
      status: 'active',
    },
    {
      id: 's2',
      rosterRowId: 'rs2',
      firstName: 'Liam',
      lastName: 'Patel',
      email: 'liam@school.org',
      status: 'active',
    },
  ] as RosterDisplayUser[];

  let approve: Record<string, Mock>;

  async function create(role = 'organization', tab = 'teachers') {
    approve = {
      approveTeachers: vi.fn().mockReturnValue(of({})),
      approveStudents: vi.fn().mockReturnValue(of({})),
      setTeacherStatus: vi.fn().mockReturnValue(of({})),
      setStudentStatus: vi.fn().mockReturnValue(of({})),
    };
    const router = { navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      imports: [PeopleComponent],
      providers: [
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: new BehaviorSubject(convertToParamMap({ tab })) },
        },
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'me', role },
            getCommonSearchText: () => of(''),
            decodeUrl: (value: string) => value,
            openToaster: vi.fn(),
          },
        },
        { provide: DashboardService, useValue: { getAllUsers: () => undefined } },
        {
          provide: RosterDisplayService,
          useValue: {
            loadTeachers: () => Promise.resolve(teachers),
            loadStudents: () => Promise.resolve(students),
          },
        },
        { provide: ApproveTeacherService, useValue: approve },
        {
          provide: TeacherStudentMapFacade,
          useValue: {
            loadRelationships: () =>
              Promise.resolve([
                { teacher_id: 't1', student_id: 's1' },
                { teacher_id: 't1', student_id: 's2' },
              ]),
          },
        },
        {
          provide: AssignTeacherService,
          useValue: {
            getAssignedStudents: () => of({ data: [] }),
            getAssignedTeachers: () => of({ data: [] }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(PeopleComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await flushPromises();
    fixture.detectChanges();
    return fixture;
  }

  const root = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const rows = (f: { nativeElement: HTMLElement }) =>
    Array.from(root(f).querySelectorAll('[data-testid="person-row"]'));
  const btn = (
    f: {
      nativeElement: HTMLElement;
    },
    text: string
  ) =>
    Array.from(root(f).querySelectorAll('button')).find((b) =>
      b.textContent?.trim().startsWith(text)
    ) as HTMLButtonElement;

  it('lists the teachers with how many students each has', async () => {
    const f = await create();
    expect(rows(f).length).toBe(3);
    expect(rows(f)[0].textContent).toContain('Elena Vance');
    expect(rows(f)[0].textContent).toContain('2 students');
    expect(rows(f)[1].textContent).toContain('0 students');
  });

  it('shows both head counts and the pending number on its filter', async () => {
    const f = await create();
    expect(root(f).textContent).toContain('3 teachers');
    expect(root(f).textContent).toContain('2 students');
    expect(btn(f, 'Pending').textContent).toContain('Pending (1)');
  });

  it('opens the first person in the inspector and switches when another row is chosen', async () => {
    const f = await create();
    expect(root(f).querySelector('[data-testid="inspector-name"]')?.textContent).toContain(
      'Elena Vance'
    );
    (rows(f)[1].querySelector('button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(root(f).querySelector('[data-testid="inspector-name"]')?.textContent).toContain(
      'Aisha Mansoor'
    );
  });

  it('filters by status without reloading', async () => {
    const f = await create();
    btn(f, 'Suspended').click();
    f.detectChanges();
    expect(rows(f).length).toBe(1);
    expect(rows(f)[0].textContent).toContain('Marcus Chen');
  });

  it('filters by the search text', async () => {
    const f = await create();
    f.componentInstance.searchText.set('aisha');
    f.detectChanges();
    expect(rows(f).length).toBe(1);
  });

  it('approves a pending teacher from the row', async () => {
    const f = await create();
    const pendingRow = rows(f)[1];
    (
      Array.from(pendingRow.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Approve')
      ) as HTMLButtonElement
    ).click();
    expect(approve['approveTeachers']).toHaveBeenCalledWith(['rt2']);
  });

  it('suspends the selected teacher from the inspector', async () => {
    const f = await create();
    root(f).querySelector<HTMLButtonElement>('[data-testid="suspend"]')!.click();
    expect(approve['setTeacherStatus']).toHaveBeenCalledWith('rt1', 'suspended');
  });

  it('offers the assignment panel only for an active person', async () => {
    const f = await create();
    expect(root(f).querySelector('app-people-assign-panel')).not.toBeNull();
    (rows(f)[1].querySelector('button') as HTMLButtonElement).click(); // pending
    f.detectChanges();
    expect(root(f).querySelector('app-people-assign-panel')).toBeNull();
    expect(root(f).textContent).toContain('Assignments open once Aisha Mansoor is active');
  });

  it('shows students with teacher counts on the students tab', async () => {
    const f = await create('organization', 'students');
    expect(rows(f).length).toBe(2);
    expect(rows(f)[0].textContent).toContain('1 teacher');
  });

  it('gives a teacher a read-only student list with no inspector', async () => {
    const f = await create('teacher', 'students');
    expect(rows(f).length).toBe(2);
    expect(root(f).querySelector('aside')).toBeNull();
    expect(root(f).textContent).not.toContain('Teachers');
  });
});
