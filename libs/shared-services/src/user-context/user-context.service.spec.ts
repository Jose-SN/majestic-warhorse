import { TestBed } from '@angular/core/testing';
import { UserModel } from '../models/user/user-model';
import { UserContextService } from './user-context.service';

describe('UserContextService', () => {
  let service: UserContextService;

  beforeEach(() => {
    service = TestBed.inject(UserContextService);
  });

  it('starts with no assigned-teacher answer, no permissions and the default admin role types', () => {
    expect(service.hasAssignedTeachers).toBeNull();
    expect(service.userPermissions).toEqual([]);
    expect(service.adminRoleType).toEqual(['organization', 'teacher']);
    expect(service.allUsersList).toEqual([]);
  });

  it('keeps the signed-in user it is given', () => {
    const user = { id: 'u1' } as UserModel;
    service.loginedUserInfo = user;
    expect(service.loginedUserInfo).toBe(user);
  });

  it('treats a null user list as empty and publishes every change', () => {
    const seen: UserModel[][] = [];
    service.getAllUsersList$().subscribe((list) => seen.push(list));

    const users = [{ id: 'u1' }] as UserModel[];
    service.allUsersList = users;
    service.allUsersList = null as unknown as UserModel[];

    expect(seen).toEqual([[], users, []]);
    expect(service.allUsersList).toEqual([]);
  });

  it('accepts the legacy alluserList setter', () => {
    const users = [{ id: 'u2' }] as UserModel[];
    service.alluserList = users;
    expect(service.allUsersList).toBe(users);
  });
});
