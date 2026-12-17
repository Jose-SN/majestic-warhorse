import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { OrgPermissionsComponent } from './org-permissions.component';
import { ICapabilityMatrix } from '@shared-services/api-service/user-role-api.service';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { UserRoleFacade } from '@shared-services/store/user-role/user-role.facade';

describe('OrgPermissionsComponent', () => {
  const matrix: ICapabilityMatrix = {
    roles: [
      { code: 'student', name: 'Student' },
      { code: 'org_admin', name: 'Organization admin' },
      { code: 'teacher', name: 'Teacher' },
    ],
    capabilities: [
      { code: 'course.create', name: 'Create courses', description: 'Build a course', roleCodes: ['org_admin', 'teacher'] },
      { code: 'roster.approve', name: 'Approve roster', description: null, roleCodes: ['org_admin'] },
    ],
  };

  function create(result: unknown = of(matrix)) {
    TestBed.configureTestingModule({
      imports: [OrgPermissionsComponent],
      providers: [
        { provide: UserRoleFacade, useValue: { capabilityMatrix: () => result } },
        {
          provide: SessionFacade,
          useValue: { activeOrganizationName: () => 'Sunday School', organizationName: () => '' },
        },
      ],
    });
    const fixture = TestBed.createComponent(OrgPermissionsComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('shows the signed-in organization', () => {
    const el = create().nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="organization"]')?.textContent).toContain('Sunday School');
  });

  it('orders role columns admin, teacher, student', () => {
    const el = create().nativeElement as HTMLElement;
    const headers = Array.from(el.querySelectorAll('thead th')).map((th) => th.textContent?.trim());
    expect(headers).toEqual(['Capability', 'Organization admin', 'Teacher', 'Student']);
  });

  it('marks which roles hold each capability, with a text alternative', () => {
    const el = create().nativeElement as HTMLElement;
    const rows = el.querySelectorAll('[data-testid="capability"]');
    expect(rows.length).toBe(2);
    const approve = rows[1].textContent ?? '';
    expect(approve).toContain('Organization admin has this capability');
    expect(approve).toContain('Teacher does not have this capability');
    expect(approve).toContain('Student does not have this capability');
  });

  it('shows an alert when the catalog cannot be loaded', () => {
    const el = create(throwError(() => ({ message: 'Boom' }))).nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Boom');
  });
});
