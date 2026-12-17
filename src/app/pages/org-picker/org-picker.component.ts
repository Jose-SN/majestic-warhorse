import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PostLoginWorkflowService } from 'src/app/core/auth/post-login-workflow.service';
import { UserOrganizationEntry } from 'src/app/models/organization-picker.model';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { IamFacade } from 'src/app/store/iam/iam.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { decodeText } from 'src/app/shared/utils/utils';
import { SessionFacade } from 'src/app/store/session/session.facade';

@Component({
  selector: 'app-org-picker',
  imports: [CommonModule],
  templateUrl: './org-picker.component.html',
  styleUrl: './org-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrgPickerComponent implements OnInit {
  readonly organizations = signal<UserOrganizationEntry[]>([]);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly isSwitchMode = signal(false);
  readonly activeOrgId = signal('');
  readonly selectedOrgId = signal<string | null>(null);
  readonly orgDropdownOpen = signal(false);
  readonly orgSearchQuery = signal('');
  readonly dropdownPanelStyle = signal<Record<string, string>>({});

  readonly orgDropdownTrigger = viewChild<ElementRef<HTMLButtonElement>>('orgDropdownTrigger');
  readonly orgSearchInput = viewChild<ElementRef<HTMLInputElement>>('orgSearchInput');

  readonly selectedOrganization = computed<UserOrganizationEntry | null>(() => {
    const id = this.selectedOrgId();
    if (!id) {
      return null;
    }
    return this.organizations().find((o) => o.id === id) ?? null;
  });

  readonly filteredOrganizations = computed<UserOrganizationEntry[]>(() => {
    const query = this.orgSearchQuery().trim().toLowerCase();
    const orgs = this.organizations();
    if (!query) {
      return orgs;
    }

    return orgs.filter((org) => {
      const name = this.displayName(org.name).toLowerCase();
      const email = (org.email || '').toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  });

  readonly canContinue = computed(() => !!this.selectedOrgId() && !this.submitting());

  constructor(
    private iam: IamFacade,
    private postLoginWorkflow: PostLoginWorkflowService,
    private logoutService: LogoutService,
    private commonService: CommonService,
    private router: Router,
    private route: ActivatedRoute,
    private host: ElementRef<HTMLElement>,
    private session: SessionFacade
  ) {}

  ngOnInit(): void {
    if (!this.session.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    this.isSwitchMode.set(this.route.snapshot.queryParamMap.get('switch') === 'true');
    const activeOrgId = this.session.organizationId() || '';
    this.activeOrgId.set(activeOrgId);
    this.selectedOrgId.set(activeOrgId || null);
    this.loadOrganizations();
  }

  get loggedInEmail(): string {
    const user = this.commonService.loginedUserInfo ?? this.readUserFromSession();
    return (user?.email || user?.contact?.email || '').trim();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.orgDropdownOpen()) {
      return;
    }
    const target = event.target as Node | null;
    const section = this.host.nativeElement.querySelector('.org-picker-section');
    if (target && section?.contains(target)) {
      return;
    }
    this.closeOrgDropdown();
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onViewportChange(): void {
    if (this.orgDropdownOpen()) {
      this.syncDropdownPanelPosition();
    }
  }

  toggleOrgDropdown(): void {
    if (this.submitting()) {
      return;
    }
    if (this.orgDropdownOpen()) {
      this.closeOrgDropdown();
      return;
    }
    this.openOrgDropdown();
  }

  openOrgDropdown(): void {
    this.orgSearchQuery.set('');
    this.orgDropdownOpen.set(true);
    requestAnimationFrame(() => {
      this.syncDropdownPanelPosition();
      this.orgSearchInput()?.nativeElement.focus();
    });
  }

  closeOrgDropdown(): void {
    this.orgDropdownOpen.set(false);
    this.orgSearchQuery.set('');
  }

  onOrgSearchInput(event: Event): void {
    this.orgSearchQuery.set((event.target as HTMLInputElement).value);
  }

  private syncDropdownPanelPosition(): void {
    const trigger = this.orgDropdownTrigger()?.nativeElement;
    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const maxPanelHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(
      180,
      Math.min(maxPanelHeight, openUp ? spaceAbove : spaceBelow)
    );

    this.dropdownPanelStyle.set({
      position: 'fixed',
      width: `${rect.width}px`,
      maxHeight: `${availableHeight}px`,
      zIndex: '1200',
    });
  }

  private async loadOrganizations(): Promise<void> {
    this.loading.set(true);
    try {
      await this.loadUserOrganizations();

      if (!this.organizations().length) {
        // Not in any organization: study on their own instead of dead-ending.
        await this.continueOnMyOwn();
        return;
      }

      // Prefer the user's current org, otherwise the first membership.
      const organizations = this.organizations();
      const selectedOrgId = this.selectedOrgId();
      if (!selectedOrgId || !organizations.some((o) => o.id === selectedOrgId)) {
        const activeOrgId = this.activeOrgId();
        this.selectedOrgId.set(
          activeOrgId && organizations.some((o) => o.id === activeOrgId)
            ? activeOrgId
            : organizations[0].id
        );
      }
    } catch {
      this.commonService.openToaster({
        message: 'Unable to load organizations. Please try again.',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    } finally {
      this.loading.set(false);
    }
  }

  /** Orgs the user already belongs to (login picker + switch mode). */
  private async loadUserOrganizations(): Promise<void> {
    const cached = this.session.pendingUserOrganizations();
    if (cached) {
      try {
        const parsed = cached as UserOrganizationEntry[];
        if (Array.isArray(parsed) && parsed.length) {
          this.organizations.set(parsed);
          return;
        }
      } catch {
        // fall through to API
      }
    }

    const user = this.commonService.loginedUserInfo ?? this.readUserFromSession();
    const organizations = await firstValueFrom(
      this.iam.loadOrganizationsForUser({
        userId: user?.id,
        email: user?.email || user?.contact?.email,
      })
    );
    this.organizations.set(organizations);
  }

  displayName(name: string): string {
    return decodeText(name);
  }

  pickOrganization(orgId: string): void {
    if (this.submitting()) return;
    this.selectedOrgId.set(orgId);
    this.closeOrgDropdown();

    // Switch mode still applies immediately on pick.
    if (this.isSwitchMode()) {
      void this.continueToDashboard();
    }
  }

  async continueToDashboard(): Promise<void> {
    const selectedOrgId = this.selectedOrgId();
    if (!this.canContinue() || !selectedOrgId) return;

    this.submitting.set(true);
    try {
      const org = this.organizations().find((o) => o.id === selectedOrgId);
      if (org?.name) {
        this.session.patch({ activeOrganizationName: org.name });
      }
      this.session.patch({
        pendingUserOrganizations: [],
        needsOrgPicker: false,
        pendingRoleIntent: null,
      });

      await this.postLoginWorkflow.selectOrganization(selectedOrgId, {
        skipRouting: true,
      });

      if (this.isSwitchMode()) {
        this.commonService.openToaster({
          message: 'Organization switched successfully.',
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
      }

      await this.postLoginWorkflow.continueRoutingForCurrentUser();
    } catch (error: any) {
      this.commonService.openToaster({
        message: error?.message || 'Unable to select organization.',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    } finally {
      this.submitting.set(false);
    }
  }

  /** Skip organizations: public courses, plus an independent teacher's courses once approved. */
  async continueOnMyOwn(): Promise<void> {
    if (this.submitting()) return;

    this.submitting.set(true);
    try {
      await this.postLoginWorkflow.enterPersonalMode();
      if (this.isSwitchMode()) {
        this.commonService.openToaster({
          message: 'Switched to your own learning space.',
          messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
        });
      }
    } catch (error: unknown) {
      this.commonService.openToaster({
        message: error instanceof Error ? error.message : 'Unable to continue on your own.',
        messageType: TOASTER_MESSAGE_TYPE.ERROR,
      });
    } finally {
      this.submitting.set(false);
    }
  }

  backToLogin(event: Event): void {
    event.preventDefault();
    this.logoutService.logOutApplication();
  }

  cancelSwitch(): void {
    this.router.navigate(['/dashboard']);
  }

  private readUserFromSession() {
    try {
      return this.session.loginDetailsValue;
    } catch {
      return null;
    }
  }
}
