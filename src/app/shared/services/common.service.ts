import { EventEmitter, Injectable } from '@angular/core';
import { UserModel } from 'src/app/pages/login-page/model/user-model';
import { IToasterModel } from '../toaster/toaster.model';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Subject, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { TOASTER_MESSAGE_TYPE } from '../toaster/toaster-info';
import { IConfirmOptions, IModelInfo } from 'src/app/components/common-dialog/model/popupmodel';
import { COMPONENT_NAME } from 'src/app/constants/popup-constants';
import { isActiveStatus } from 'src/app/models/user-status.model';
import { SessionFacade } from 'src/app/store/session/session.facade';

@Injectable({
  providedIn: 'root',
})
export class CommonService {
  public loginedUserInfo!: UserModel;
  /** For students: true = has teachers from teacher_students table, false = none, null = not yet checked */
  public hasAssignedTeachers: boolean | null = null;
  public userPermissions: string[] = [];
  private _allUsersList: UserModel[] = [];
  private allUsersList$ = new BehaviorSubject<UserModel[]>([]);
  public adminRoleType: string[] = ['organization', 'teacher'];
  private openpopupModel$: Subject<any> = new Subject<any>();
  private closePopupModel$: Subject<any> = new Subject<any>();
  /** Pending resolver for the current confirm dialog, if one is open. */
  private confirmResolver?: (result: boolean) => void;
  private commonSearchText: Subject<string> = new BehaviorSubject('');
  private userProfile$ = new BehaviorSubject<UserModel | null>(null);
  public onlineStatusChanged = new EventEmitter<boolean>();
  constructor(
    private toastrService: ToastrService,
    private session: SessionFacade
  ) {
    this.initializeStatus();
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
  public openToaster(toasterData: IToasterModel) {
    const commonConfig = {
      timeOut: 5000,
    };
    switch (toasterData.messageType) {
      case TOASTER_MESSAGE_TYPE.SUCCESS:
        this.toastrService.success(toasterData.message, '', commonConfig);
        break;
      case TOASTER_MESSAGE_TYPE.WARNING:
        this.toastrService.warning(toasterData.message, '', commonConfig);
        break;
      case TOASTER_MESSAGE_TYPE.ERROR:
        this.toastrService.error(toasterData.message, '', commonConfig);
        break;
      case TOASTER_MESSAGE_TYPE.INFO:
        this.toastrService.info(toasterData.message, '', commonConfig);
        break;
    }
  }
  public handleError(errorHandler: HttpErrorResponse) {
    return throwError(() => errorHandler.error);
  }
  public isEmpty(object: { [key: string]: string | number }) {
    return Object.keys(object).length === 0;
  }
  public openPopupModel(modalInfo: IModelInfo) {
    this.openpopupModel$.next(modalInfo);
  }
  public getOpenpopupModelHandle() {
    return this.openpopupModel$.asObservable();
  }
  public closePopupModel(close: boolean) {
    this.closePopupModel$.next(close);
  }
  public closePopupModelHandle() {
    return this.closePopupModel$.asObservable();
  }

  /**
   * Open the shared confirm dialog and resolve with the user's choice.
   * Replaces native `window.confirm` so confirmations match the app's dialog.
   */
  public openConfirm(options: IConfirmOptions): Promise<boolean> {
    // Settle any dialog still pending (defensive) before opening a new one.
    this.settleConfirm(false);
    return new Promise<boolean>((resolve) => {
      this.confirmResolver = resolve;
      this.openPopupModel({
        data: options,
        title: options.title ?? 'Please confirm',
        componentName: COMPONENT_NAME.CONFIRM,
      });
    });
  }

  /** Resolve the open confirm dialog once; later calls are a no-op until the next open. */
  public settleConfirm(result: boolean) {
    const resolver = this.confirmResolver;
    this.confirmResolver = undefined;
    resolver?.(result);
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
