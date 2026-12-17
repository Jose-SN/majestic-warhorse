import { EventEmitter, inject, Injectable } from '@angular/core';
import { UserContextService, UserModel } from '@shared-services';
import { IToasterModel } from '@shared-services';
import { BehaviorSubject, Subject } from 'rxjs';
import { ActivityService } from '@shared-services';
import { TOASTER_MESSAGE_TYPE } from '@shared-services';
import { isActiveStatus } from '@shared-services';
import { SessionFacade } from '@shared-services/store/session/session.facade';

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  private readonly userContext = inject(UserContextService);
  private commonSearchText: Subject<string> = new BehaviorSubject('');
  private userProfile$ = new BehaviorSubject<UserModel | null>(null);
  public onlineStatusChanged = new EventEmitter<boolean>();
  constructor(
    private activity: ActivityService,
    private session: SessionFacade
  ) {
    this.initializeStatus();
  }

  // State below lives in UserContextService (shared-services); these accessors keep existing callers working.
  get loginedUserInfo(): UserModel {
    return this.userContext.loginedUserInfo;
  }
  set loginedUserInfo(value: UserModel) {
    this.userContext.loginedUserInfo = value;
  }
  get hasAssignedTeachers(): boolean | null {
    return this.userContext.hasAssignedTeachers;
  }
  set hasAssignedTeachers(value: boolean | null) {
    this.userContext.hasAssignedTeachers = value;
  }
  get userPermissions(): string[] {
    return this.userContext.userPermissions;
  }
  set userPermissions(value: string[]) {
    this.userContext.userPermissions = value;
  }
  get adminRoleType(): string[] {
    return this.userContext.adminRoleType;
  }
  set adminRoleType(value: string[]) {
    this.userContext.adminRoleType = value;
  }

  /** Emit when the logged-in user's profile fields change (e.g. avatar update). */
  notifyUserProfileUpdated(user?: UserModel): void {
    const next = user ?? this.loginedUserInfo;
    if (next) {
      this.loginedUserInfo = next;
      this.userProfile$.next(next);
    }
  }

  getUserProfile$() {
    return this.userProfile$.asObservable();
  }
  get allUsersList(): UserModel[] {
    return this.userContext.allUsersList;
  }
  set allUsersList(value: UserModel[]) {
    this.userContext.allUsersList = value;
  }
  set alluserList(userList: UserModel[]) {
    this.userContext.allUsersList = userList;
  }
  getAllUsersList$() {
    return this.userContext.getAllUsersList$();
  }
  public openToaster(toasterData: IToasterModel) {
    switch (toasterData.messageType) {
      case TOASTER_MESSAGE_TYPE.SUCCESS:
        this.activity.success(toasterData.message);
        break;
      case TOASTER_MESSAGE_TYPE.WARNING:
        this.activity.warn(toasterData.message);
        break;
      case TOASTER_MESSAGE_TYPE.ERROR:
        this.activity.error(toasterData.message);
        break;
      case TOASTER_MESSAGE_TYPE.INFO:
        this.activity.info(toasterData.message);
        break;
    }
  }
  public isEmpty(object: { [key: string]: string | number }) {
    return Object.keys(object).length === 0;
  }
  transformText(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  /** True when session has at least one active/approved course user-role. */
  hasApprovedUserRole(): boolean {
    const roles = this.session.userRolesValue as Array<{ status?: string }>;
    if (!Array.isArray(roles) || !roles.length) {
      return false;
    }
    return roles.some((role) => isActiveStatus(role.status));
  }

  /** Teacher/student waiting on organization approval (no active user-roles). */
  isAwaitingOrganizationApproval(): boolean {
    // On their own (no organization) there is nothing to wait for.
    if (this.session.contextMode() === 'personal') {
      return false;
    }
    const role = this.loginedUserInfo?.role || '';
    if (role !== 'teacher' && role !== 'student') {
      return false;
    }
    return !this.hasApprovedUserRole();
  }

  private initializeStatus() {
    // Emit the current status on service initialization
    this.emitOnlineStatus();
    // Listen for online and offline events
    window.addEventListener('online', () => this.emitOnlineStatus());
    window.addEventListener('offline', () => this.emitOnlineStatus());
  }
  private emitOnlineStatus() {
    this.onlineStatusChanged.emit(navigator.onLine);
  }
  formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${this.paddingZero(hours)}:${this.paddingZero(minutes)}:${this.paddingZero(remainingSeconds)}`;
  }
  paddingZero(number: number): string {
    return number < 10 ? `0${number}` : `${number}`;
  }
  decodeUrl(url: string = '') {
    return url.replace(/&#x2F;/g, '/');
    // return new DOMParser().parseFromString(url, "text/html").documentElement.textContent;
  }
  /**
   * Profile photo URL for the signed-in user, decoded and ready for `<img src>`.
   * Prefers the full record in `allUsersList` (what account settings shows) over the
   * login payload, and returns '' when the user has no photo.
   */
  getProfileImageUrl(): string {
    const logged = this.loginedUserInfo;
    const record = this.allUsersList.find((user) => user.id === logged?.id) ?? logged;
    const raw = record?.profileImage || record?.profile_image || logged?.profileImage || logged?.profile_image || '';
    return typeof raw === 'string' ? this.decodeUrl(raw.trim()) : '';
  }
  setCommonSearchText(searchText: string) {
    this.commonSearchText.next(searchText);
  }
  getCommonSearchText(){
    return this.commonSearchText.asObservable();
  }
}
