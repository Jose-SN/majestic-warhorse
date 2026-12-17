import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { UserModel } from '../models/user/user-model';

/**
 * Signed-in user and roster state that the data layer and the UI both read.
 * Holds plain values only, so it has no UI or store dependencies and can be
 * shared with the mobile and desktop apps.
 */
@Injectable({ providedIn: 'root' })
export class UserContextService {
  loginedUserInfo!: UserModel;
  /** For students: true = has teachers from teacher_students, false = none, null = not yet checked. */
  hasAssignedTeachers: boolean | null = null;
  userPermissions: string[] = [];
  adminRoleType: string[] = ['organization', 'teacher'];

  private _allUsersList: UserModel[] = [];
  private readonly allUsersList$ = new BehaviorSubject<UserModel[]>([]);

  get allUsersList(): UserModel[] {
    return this._allUsersList;
  }
  set allUsersList(value: UserModel[]) {
    this._allUsersList = value ?? [];
    this.allUsersList$.next(this._allUsersList);
  }
  set alluserList(userList: UserModel[]) {
    this.allUsersList = userList;
  }
  getAllUsersList$() {
    return this.allUsersList$.asObservable();
  }
}
