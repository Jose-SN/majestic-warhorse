import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PeopleAssignPanelComponent } from './people-assign-panel.component';
import { SessionFacade } from '@web-app/store/session/session.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { AssignTeacherService } from '@web-app/components/assign-teachers/assign-teacher.service';
import { RosterDisplayUser } from '@web-app/services/api-service/roster-display.service';

describe('PeopleAssignPanelComponent', () => {
  const teacher = {
    id: 't1',
    firstName: 'Elena',
    lastName: 'Vance',
    status: 'active',
  } as RosterDisplayUser;
  const students = [
    { id: 's1', firstName: 'Maya', lastName: 'Lin', email: 'maya@school.org', status: 'active' },
    { id: 's2', firstName: 'Liam', lastName: 'Patel', email: 'liam@school.org', status: 'active' },
    { id: 's3', firstName: 'Mara', lastName: 'Pending', status: 'pending' },
  ] as RosterDisplayUser[];

  let assign: {
    getAssignedStudents: Mock;
    getAssignedTeachers: Mock;
    assignStudentsToTeacher: Mock;
    unassignStudentsFromTeacher: Mock;
  };
  let toaster: Mock;

  async function create(assignedIds: string[] = ['s1']) {
    assign = {
      getAssignedStudents: vi
        .fn()
        .mockReturnValue(of({ data: assignedIds.map((id) => ({ student_id: id })) })),
      getAssignedTeachers: vi.fn().mockReturnValue(of({ data: [] })),
      assignStudentsToTeacher: vi.fn().mockReturnValue(of({ success: true })),
      unassignStudentsFromTeacher: vi.fn().mockReturnValue(of({ success: true })),
    };
    toaster = vi.fn();
    TestBed.configureTestingModule({
      imports: [PeopleAssignPanelComponent],
      providers: [
        { provide: SessionFacade, useValue: { organizationId: () => 'org1' } },
        { provide: CommonService, useValue: { openToaster: toaster } },
        { provide: AssignTeacherService, useValue: assign },
      ],
    });
    const fixture = TestBed.createComponent(PeopleAssignPanelComponent);
    fixture.componentRef.setInput('context', { user: teacher, kind: 'teacher' });
    fixture.componentRef.setInput('candidates', students);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  const el = (f: { nativeElement: HTMLElement }) => f.nativeElement;
  const type = async (f: Awaited<ReturnType<typeof create>>, value: string) => {
    const input = el(f).querySelector<HTMLInputElement>('#assign-search')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };

  it('lists who is already assigned, resolved to names', async () => {
    const f = await create(['s1']);
    const rows = el(f).querySelectorAll('[data-testid="assigned-row"]');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Maya Lin');
    expect(el(f).textContent).toContain('Currently assigned (1)');
    expect(assign.getAssignedStudents).toHaveBeenCalledWith('t1', 'org1');
  });

  it('labels the box for the person being edited', async () => {
    const f = await create();
    expect(el(f).querySelector('label')?.textContent).toContain('Assign students to Elena Vance');
  });

  it('suggests only active people who are not assigned yet', async () => {
    const f = await create(['s1']);
    await type(f, 'ma');
    const list = el(f).querySelector('ul[aria-label="Matching people"]')!;
    expect(list.textContent).toContain('No active students match'); // Maya is assigned, Mara is pending
    expect(list.textContent).not.toContain('Maya Lin');
    expect(list.textContent).not.toContain('Mara Pending');
    await type(f, 'liam');
    expect(el(f).querySelector('ul[aria-label="Matching people"]')?.textContent).toContain(
      'Liam Patel'
    );
  });

  it('adds the best match with + Assign and enables saving', async () => {
    const f = await create(['s1']);
    const save = el(f).querySelector<HTMLButtonElement>('[data-testid="save-assignments"]')!;
    expect(save.disabled).toBe(true);
    await type(f, 'liam');
    Array.from(el(f).querySelectorAll('button'))
      .find((b) => b.textContent?.includes('+ Assign'))!
      .click();
    f.detectChanges();
    expect(el(f).querySelectorAll('[data-testid="assigned-row"]').length).toBe(2);
    expect(save.disabled).toBe(false);
  });

  it('unassigns with × and saves the removal, then the new list', async () => {
    const f = await create(['s1', 's2']);
    el(f).querySelector<HTMLButtonElement>('[aria-label="Unassign Maya Lin"]')!.click();
    f.detectChanges();
    el(f).querySelector<HTMLButtonElement>('[data-testid="save-assignments"]')!.click();
    expect(assign.unassignStudentsFromTeacher).toHaveBeenCalledWith({
      teacher_id: 't1',
      unassign_student_ids: ['s1'],
    });
    expect(assign.assignStudentsToTeacher).toHaveBeenCalledWith([
      { teacher_id: 't1', student_ids: ['s2'], unassign_student_ids: ['s1'] },
    ]);
  });

  it('tells the page when assignments were saved', async () => {
    const f = await create([]);
    let saved = 0;
    f.componentInstance.saved.subscribe(() => saved++);
    await type(f, 'maya');
    f.componentInstance.addFirstMatch();
    f.componentInstance.save();
    expect(assign.assignStudentsToTeacher).toHaveBeenCalled();
    expect(saved).toBe(1);
    expect(toaster).toHaveBeenCalled();
  });
});
